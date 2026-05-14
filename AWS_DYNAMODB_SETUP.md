# Set Up DynamoDB for arkplacements

This portal can use DynamoDB for the admin job feed. When enabled, jobs posted from `admin.html` are stored in DynamoDB and shown live on:

- Home page Talent Pipeline
- Home page Current Focus Roles
- Jobs page

## 1. Create The Jobs Table

Recommended Region for India: `ap-south-1`.

```powershell
aws dynamodb create-table `
  --region ap-south-1 `
  --table-name ArkJobs `
  --attribute-definitions AttributeName=id,AttributeType=S `
  --key-schema AttributeName=id,KeyType=HASH `
  --billing-mode PAY_PER_REQUEST
```

Table design:

- Table name: `ArkJobs`
- Partition key: `id`
- Key type: String
- Billing mode: On-demand

## 2. Give The App Permission

Attach this IAM policy to the Elastic Beanstalk EC2 instance role, or to the role used by your hosting service.

Replace `ACCOUNT_ID` with your AWS account id.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "dynamodb:Scan",
        "dynamodb:PutItem",
        "dynamodb:DeleteItem"
      ],
      "Resource": "arn:aws:dynamodb:ap-south-1:ACCOUNT_ID:table/ArkJobs"
    }
  ]
}
```

## 3. Enable DynamoDB In The App

Set these Elastic Beanstalk environment properties:

```powershell
eb setenv `
  JOBS_BACKEND=dynamodb `
  DYNAMODB_JOBS_TABLE=ArkJobs `
  AWS_REGION=ap-south-1
```

Keep your existing admin environment variables too:

```powershell
eb setenv `
  ADMIN_EMAIL=admin@arkplacements.com `
  ADMIN_PASSWORD=<secure-password> `
  ADMIN_TOKEN=<secure-random-token> `
  NODE_ENV=production
```

## 4. Deploy

After setting the table and environment variables:

```powershell
npm install
eb deploy
```

## Local Fallback

If `JOBS_BACKEND` and `DYNAMODB_JOBS_TABLE` are not set, the portal continues using `data/jobs.json` locally.
