import { createHash, randomBytes } from 'node:crypto';
import {
  DynamoDBClient,
  PutItemCommand,
  QueryCommand,
  UpdateItemCommand,
} from '@aws-sdk/client-dynamodb';

const TABLE_NAME = process.env.TABLE_NAME;
const HASH_SALT = process.env.HASH_SALT || '';
const ddb = new DynamoDBClient({});

const OWN_HOSTS = new Set(['dense.vberkoz.com', 'www.dense.vberkoz.com', 'localhost', '127.0.0.1']);
const PATH_RE = /^\/(?:[A-Za-z0-9][A-Za-z0-9._/-]{0,78})?$/;
const HOST_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/;
const CC_RE = /^[A-Z]{2}$/;
const B64_RE = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;

function jsonResponse(status, payload, cors = false) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  };
  if (cors) headers['Access-Control-Allow-Origin'] = '*';
  return { statusCode: status, headers, body: JSON.stringify(payload) };
}

function sanitizePath(raw) {
  if (typeof raw !== 'string') return null;
  let p = raw.trim().split('?', 1)[0].split('#', 1)[0].trim();
  p = p.replace(/\/+/g, '/');
  if (!p.startsWith('/')) p = '/' + p;
  if (p.endsWith('/index.html') || p.endsWith('/index.htm')) {
    p = p.replace(/\/index\.html?$/, '') || '/';
  } else if (p.endsWith('.html')) {
    p = p.slice(0, -5) || '/';
  }
  if (p.length > 1 && p.endsWith('/')) {
    p = p.replace(/\/+$/, '') || '/';
  }
  if (
    p.length > 80 ||
    p.includes('..') ||
    p.startsWith('/api') ||
    p.startsWith('/_cfn-artifacts') ||
    !PATH_RE.test(p)
  ) {
    return null;
  }
  return p;
}

function extractRefHost(payload, headers) {
  let raw;
  if (Object.hasOwn(payload, 'ref')) {
    raw = typeof payload.ref === 'string' ? payload.ref.trim() : '';
  } else {
    raw = (headers.referer || '').trim();
  }
  if (!raw) return 'direct';
  let host;
  if (raw.includes('://')) {
    try {
      host = (new URL(raw).hostname || '').toLowerCase();
    } catch {
      return 'direct';
    }
  } else {
    host = raw.toLowerCase();
  }
  host = host.replace(/\.+$/, '').slice(0, 80);
  if (!host || OWN_HOSTS.has(host) || !HOST_RE.test(host)) return 'direct';
  return host;
}

function classifyScheme(raw) {
  const s = String(raw ?? '').trim().toLowerCase();
  return s === 'dark' || s === 'light' ? s : 'unknown';
}

function extractCountry(headers) {
  const cc = (headers['cloudfront-viewer-country'] || '').trim().toUpperCase();
  return CC_RE.test(cc) ? cc : 'XX';
}

function extractDevice(headers, payload) {
  if ((headers['cloudfront-is-tablet-viewer'] || '').trim().toLowerCase() === 'true') return 'tablet';
  if ((headers['cloudfront-is-mobile-viewer'] || '').trim().toLowerCase() === 'true') return 'mobile';
  if ((headers['cloudfront-is-desktop-viewer'] || '').trim().toLowerCase() === 'true') return 'desktop';
  const vw = payload.vw;
  if (typeof vw === 'number' && Number.isFinite(vw) && vw > 0) {
    if (vw < 768) return 'mobile';
    if (vw < 1024) return 'tablet';
    return 'desktop';
  }
  return 'desktop';
}

function extractClientIp(headers, event) {
  const xff = (headers['x-forwarded-for'] || '').split(',')[0].trim();
  if (xff) return xff;
  return (event.requestContext?.http?.sourceIp || '').trim();
}

async function queryAll(params) {
  const items = [];
  let exclusiveStartKey;
  do {
    const resp = await ddb.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        ...params,
        ...(exclusiveStartKey ? { ExclusiveStartKey: exclusiveStartKey } : {}),
      })
    );
    if (resp.Items) items.push(...resp.Items);
    exclusiveStartKey = resp.LastEvaluatedKey;
  } while (exclusiveStartKey);
  return items;
}

async function handleCollect(event, headers) {
  const rawBody = event.body || '';
  let bodyBytes;
  if (event.isBase64Encoded) {
    if (typeof rawBody !== 'string' || !B64_RE.test(rawBody)) {
      return jsonResponse(400, { error: 'invalid body' });
    }
    bodyBytes = Buffer.from(rawBody, 'base64');
  } else {
    bodyBytes = Buffer.from(rawBody, 'utf8');
  }

  if (bodyBytes.length > 2048) {
    return jsonResponse(413, { error: 'payload too large' });
  }

  let payload;
  try {
    payload = JSON.parse(bodyBytes.length ? bodyBytes.toString('utf8') : '{}');
  } catch {
    return jsonResponse(400, { error: 'invalid json' });
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return jsonResponse(400, { error: 'invalid payload' });
  }

  const path = sanitizePath(Object.hasOwn(payload, 'path') ? payload.path : '/');
  if (path === null) {
    return jsonResponse(400, { error: 'invalid path' });
  }

  const ref = extractRefHost(payload, headers);
  const scheme = classifyScheme(payload.scheme);
  const cc = extractCountry(headers);
  const dev = extractDevice(headers, payload);

  const nowDt = new Date();
  const nowTs = Math.floor(nowDt.getTime() / 1000);
  const day = nowDt.toISOString().slice(0, 10);

  const ip = extractClientIp(headers, event);
  const ua = headers['user-agent'] || event.requestContext?.http?.userAgent || '';
  const uvHash = createHash('sha256')
    .update(`${day}|${HASH_SALT}|${ip}|${ua}`)
    .digest('hex')
    .slice(0, 16);

  let isUnique = true;
  try {
    await ddb.send(
      new PutItemCommand({
        TableName: TABLE_NAME,
        Item: {
          PK: { S: `UV#${day}` },
          SK: { S: uvHash },
          ttl: { N: String(nowTs + 48 * 3600) },
        },
        ConditionExpression: 'attribute_not_exists(PK)',
      })
    );
  } catch (err) {
    if (err?.name === 'ConditionalCheckFailedException') {
      isUnique = false;
    } else {
      throw err;
    }
  }

  const ttl365 = String(nowTs + 365 * 86400);
  const exprNames = { '#ttl': 'ttl', '#views': 'views' };
  const addParts = ['#views :one'];
  if (isUnique) {
    exprNames['#uniques'] = 'uniques';
    addParts.push('#uniques :one');
  }
  if (scheme === 'dark') {
    addParts.push('s_dark :one');
  } else if (scheme === 'light') {
    addParts.push('s_light :one');
  }
  addParts.push(`d_${dev} :one`);

  const dimWrites = [
    ['DIM#P', path],
    ['DIM#R', ref],
    ['DIM#C', cc],
  ].map(([pk, dimVal]) =>
    ddb.send(
      new UpdateItemCommand({
        TableName: TABLE_NAME,
        Key: { PK: { S: pk }, SK: { S: `${day}#${dimVal}` } },
        UpdateExpression: 'ADD #views :one SET #ttl = :ttl',
        ExpressionAttributeNames: { '#views': 'views', '#ttl': 'ttl' },
        ExpressionAttributeValues: { ':one': { N: '1' }, ':ttl': { N: ttl365 } },
      })
    )
  );

  await Promise.all([
    ddb.send(
      new UpdateItemCommand({
        TableName: TABLE_NAME,
        Key: { PK: { S: 'DAILY' }, SK: { S: day } },
        UpdateExpression: `ADD ${addParts.join(', ')} SET #ttl = :ttl`,
        ExpressionAttributeNames: exprNames,
        ExpressionAttributeValues: { ':one': { N: '1' }, ':ttl': { N: ttl365 } },
      })
    ),
    ...dimWrites,
    ddb.send(
      new PutItemCommand({
        TableName: TABLE_NAME,
        Item: {
          PK: { S: 'EVT' },
          SK: { S: `${nowDt.toISOString()}#${randomBytes(2).toString('hex')}` },
          path: { S: path },
          ref: { S: ref },
          cc: { S: cc },
          dev: { S: dev },
          scheme: { S: scheme },
          ttl: { N: String(nowTs + 7 * 86400) },
        },
      })
    ),
  ]);

  return { statusCode: 204, headers: { 'Cache-Control': 'no-store' }, body: '' };
}

function aggDim(items) {
  const counts = new Map();
  for (const item of items) {
    const sk = item.SK?.S || '';
    const idx = sk.indexOf('#');
    if (idx === -1) continue;
    const key = sk.slice(idx + 1);
    const views = Number.parseInt(item.views?.N || '0', 10);
    counts.set(key, (counts.get(key) || 0) + views);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .slice(0, 25);
}

async function handleStats(event) {
  const qs = event.queryStringParameters || {};
  const rawDays = String(qs.days ?? '14').trim();
  let days = /^-?\d+$/.test(rawDays) ? Number.parseInt(rawDays, 10) : 14;
  days = Math.max(1, Math.min(90, days));

  const nowDt = new Date();
  const endMs = Date.UTC(nowDt.getUTCFullYear(), nowDt.getUTCMonth(), nowDt.getUTCDate());
  const startMs = endMs - (days - 1) * 86400000;
  const startStr = new Date(startMs).toISOString().slice(0, 10);
  const endStr = new Date(endMs).toISOString().slice(0, 10);

  const dimQuery = (pk) =>
    queryAll({
      KeyConditionExpression: 'PK = :pk AND SK BETWEEN :start AND :end',
      ExpressionAttributeValues: {
        ':pk': { S: pk },
        ':start': { S: `${startStr}#` },
        ':end': { S: `${endStr}#\uffff` },
      },
    });

  const [dailyItems, pageItems, refItems, countryItems, evtResp] = await Promise.all([
    queryAll({
      KeyConditionExpression: 'PK = :pk AND SK BETWEEN :start AND :end',
      ExpressionAttributeValues: {
        ':pk': { S: 'DAILY' },
        ':start': { S: startStr },
        ':end': { S: endStr },
      },
    }),
    dimQuery('DIM#P'),
    dimQuery('DIM#R'),
    dimQuery('DIM#C'),
    ddb.send(
      new QueryCommand({
        TableName: TABLE_NAME,
        KeyConditionExpression: 'PK = :pk',
        ExpressionAttributeValues: { ':pk': { S: 'EVT' } },
        ScanIndexForward: false,
        Limit: 25,
      })
    ),
  ]);

  const dailyMap = new Map();
  let totalViews = 0;
  let totalUniques = 0;
  let sDark = 0;
  let sLight = 0;
  let dDesktop = 0;
  let dMobile = 0;
  let dTablet = 0;

  for (const item of dailyItems) {
    const sk = item.SK.S;
    const v = Number.parseInt(item.views?.N || '0', 10);
    const u = Number.parseInt(item.uniques?.N || '0', 10);
    dailyMap.set(sk, [v, u]);
    totalViews += v;
    totalUniques += u;
    sDark += Number.parseInt(item.s_dark?.N || '0', 10);
    sLight += Number.parseInt(item.s_light?.N || '0', 10);
    dDesktop += Number.parseInt(item.d_desktop?.N || '0', 10);
    dMobile += Number.parseInt(item.d_mobile?.N || '0', 10);
    dTablet += Number.parseInt(item.d_tablet?.N || '0', 10);
  }

  const daily = [];
  for (let offset = 0; offset < days; offset++) {
    const dStr = new Date(startMs + offset * 86400000).toISOString().slice(0, 10);
    const [v, u] = dailyMap.get(dStr) || [0, 0];
    daily.push({ date: dStr, views: v, uniques: u });
  }

  const pages = aggDim(pageItems).map(([path, views]) => ({ path, views }));
  const referrers = aggDim(refItems).map(([ref, views]) => ({ ref, views }));
  const countries = aggDim(countryItems).map(([cc, views]) => ({ cc, views }));
  const schemes = {
    dark: sDark,
    light: sLight,
    unknown: Math.max(0, totalViews - sDark - sLight),
  };
  const devices = {
    desktop: dDesktop,
    mobile: dMobile,
    tablet: dTablet,
  };
  const recent = (evtResp.Items || []).map((it) => {
    const sk = it.SK?.S || '';
    const idx = sk.indexOf('#');
    return {
      ts: idx === -1 ? sk : sk.slice(0, idx),
      path: it.path?.S || '/',
      ref: it.ref?.S || 'direct',
      cc: it.cc?.S || 'XX',
      dev: it.dev?.S || 'desktop',
      scheme: it.scheme?.S || 'unknown',
    };
  });

  return jsonResponse(
    200,
    {
      days,
      start: startStr,
      end: endStr,
      generated_at: nowDt.toISOString().slice(0, 19) + 'Z',
      totals: { views: totalViews, uniques: totalUniques },
      daily,
      pages,
      referrers,
      countries,
      devices,
      schemes,
      recent,
    },
    true
  );
}

export async function handler(event) {
  const headers = {};
  for (const [k, v] of Object.entries(event.headers || {})) {
    headers[k.toLowerCase()] = v;
  }
  const http = event.requestContext?.http || {};
  const method = (http.method || '').toUpperCase();
  const rawPath = event.rawPath || http.path || '';

  if (method === 'POST' && rawPath === '/api/collect') {
    return handleCollect(event, headers);
  }
  if (method === 'GET' && rawPath === '/api/stats') {
    return handleStats(event);
  }
  return jsonResponse(404, { error: 'not found' });
}
