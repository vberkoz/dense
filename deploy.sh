#!/usr/bin/env bash
set -euo pipefail

PROFILE="${AWS_PROFILE:-basil}"
REGION="${AWS_REGION:-us-east-1}"
STACK_NAME="${STACK_NAME:-dense-site}"
DOMAIN_NAME="${DOMAIN_NAME:-dense.vberkoz.com}"
HOSTED_ZONE_ID="${HOSTED_ZONE_ID:-}"
PACKAGED_TEMPLATE=".cfn-packaged.yaml"

trap 'rm -f "$PACKAGED_TEMPLATE"' EXIT

stack_output() {
  aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --profile "$PROFILE" \
    --region "$REGION" \
    --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" \
    --output text 2>/dev/null || true
}

stack_param() {
  aws cloudformation describe-stacks \
    --stack-name "$STACK_NAME" \
    --profile "$PROFILE" \
    --region "$REGION" \
    --query "Stacks[0].Parameters[?ParameterKey=='$1'].ParameterValue" \
    --output text 2>/dev/null || true
}

ARTIFACT_BUCKET="${ARTIFACT_BUCKET:-$(stack_output BucketName)}"
if [[ -z "$ARTIFACT_BUCKET" || "$ARTIFACT_BUCKET" == "None" ]]; then
  echo "Error: Could not resolve BucketName from stack '$STACK_NAME'. Set ARTIFACT_BUCKET for initial deploy." >&2
  exit 1
fi

if [[ -z "$HOSTED_ZONE_ID" ]]; then
  HOSTED_ZONE_ID="$(stack_param HostedZoneId)"
fi
if [[ -z "$HOSTED_ZONE_ID" || "$HOSTED_ZONE_ID" == "None" ]]; then
  HOSTED_ZONE_ID="$(
    aws route53 list-hosted-zones-by-name \
      --dns-name "${DOMAIN_NAME}." \
      --max-items 1 \
      --profile "$PROFILE" \
      --query 'HostedZones[0].Id' \
      --output text 2>/dev/null | sed 's|^/hostedzone/||' || true
  )"
fi
if [[ -z "$HOSTED_ZONE_ID" || "$HOSTED_ZONE_ID" == "None" ]]; then
  echo "Error: Could not resolve HostedZoneId for '$DOMAIN_NAME'. Set HOSTED_ZONE_ID." >&2
  exit 1
fi

aws cloudformation package \
  --template-file cloudformation.yaml \
  --s3-bucket "$ARTIFACT_BUCKET" \
  --s3-prefix _cfn-artifacts \
  --output-template-file "$PACKAGED_TEMPLATE" \
  --profile "$PROFILE" \
  --region "$REGION"

aws cloudformation validate-template \
  --template-body "file://$PACKAGED_TEMPLATE" \
  --profile "$PROFILE" \
  --region "$REGION" >/dev/null

aws cloudformation deploy \
  --template-file "$PACKAGED_TEMPLATE" \
  --stack-name "$STACK_NAME" \
  --region "$REGION" \
  --profile "$PROFILE" \
  --capabilities CAPABILITY_IAM \
  --no-fail-on-empty-changeset \
  --parameter-overrides "DomainName=$DOMAIN_NAME" "HostedZoneId=$HOSTED_ZONE_ID"

BUCKET_NAME="$(stack_output BucketName)"
DISTRIBUTION_ID="$(stack_output DistributionId)"

aws s3 sync . "s3://$BUCKET_NAME" \
  --profile "$PROFILE" \
  --region "$REGION" \
  --exclude "*" \
  --include "*.html" \
  --include "favicon.svg" \
  --include "src/*.css" \
  --include "src/*.js" \
  --include "vberkoz/*.css" \
  --include "vberkoz/*.js" \
  --include "vberkoz/*.jpg" \
  --include "vberkoz/*.svg" \
  --exclude "_cfn-artifacts/*" \
  --delete

aws s3 cp . "s3://$BUCKET_NAME/" \
  --recursive \
  --profile "$PROFILE" \
  --region "$REGION" \
  --exclude "*" \
  --include "*.html" \
  --cache-control "no-cache, must-revalidate" \
  --content-type "text/html; charset=utf-8"

aws s3 cp favicon.svg "s3://$BUCKET_NAME/favicon.svg" \
  --profile "$PROFILE" \
  --region "$REGION" \
  --cache-control "public, max-age=604800" \
  --content-type "image/svg+xml"

aws s3 cp src "s3://$BUCKET_NAME/src/" \
  --recursive \
  --profile "$PROFILE" \
  --region "$REGION" \
  --exclude "*" \
  --include "*.css" \
  --cache-control "public, max-age=86400" \
  --content-type "text/css; charset=utf-8"

aws s3 cp src "s3://$BUCKET_NAME/src/" \
  --recursive \
  --profile "$PROFILE" \
  --region "$REGION" \
  --exclude "*" \
  --include "*.js" \
  --cache-control "public, max-age=86400" \
  --content-type "text/javascript; charset=utf-8"

aws s3 cp vberkoz "s3://$BUCKET_NAME/vberkoz/" \
  --recursive \
  --profile "$PROFILE" \
  --region "$REGION" \
  --exclude "*" \
  --include "*.css" \
  --cache-control "public, max-age=86400" \
  --content-type "text/css; charset=utf-8"

aws s3 cp vberkoz "s3://$BUCKET_NAME/vberkoz/" \
  --recursive \
  --profile "$PROFILE" \
  --region "$REGION" \
  --exclude "*" \
  --include "*.js" \
  --cache-control "public, max-age=86400" \
  --content-type "text/javascript; charset=utf-8"

aws s3 cp vberkoz "s3://$BUCKET_NAME/vberkoz/" \
  --recursive \
  --profile "$PROFILE" \
  --region "$REGION" \
  --exclude "*" \
  --include "*.jpg" \
  --cache-control "public, max-age=604800" \
  --content-type "image/jpeg"

aws s3 cp vberkoz "s3://$BUCKET_NAME/vberkoz/" \
  --recursive \
  --profile "$PROFILE" \
  --region "$REGION" \
  --exclude "*" \
  --include "*.svg" \
  --cache-control "public, max-age=604800" \
  --content-type "image/svg+xml"

aws cloudfront create-invalidation \
  --distribution-id "$DISTRIBUTION_ID" \
  --paths "/*" \
  --profile "$PROFILE"
