# Deploy arkplacements to AWS Elastic Beanstalk

This portal is prepared as a Node.js app for AWS Elastic Beanstalk.

## Required AWS environment variables

Set these in Elastic Beanstalk Configuration > Software > Environment properties:

- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`
- `ADMIN_TOKEN`
- `NODE_ENV=production`
- `JOBS_BACKEND=dynamodb`
- `DYNAMODB_JOBS_TABLE=ArkJobs`
- `AWS_REGION=ap-south-1`

Do not use the demo defaults in production.

## Console deployment

1. Create an Elastic Beanstalk application.
2. Choose the Node.js platform.
3. Upload a ZIP of this project root.
4. Set the environment variables listed above.
5. Open the generated Elastic Beanstalk URL.

## CLI deployment

Install and configure AWS CLI + EB CLI locally, then run:

```powershell
eb init arkplacements-portal --platform node.js --region ap-south-1
eb create arkplacements-prod
eb setenv ADMIN_EMAIL=admin@arkplacements.com ADMIN_PASSWORD=<secure-password> ADMIN_TOKEN=<secure-random-token> NODE_ENV=production JOBS_BACKEND=dynamodb DYNAMODB_JOBS_TABLE=ArkJobs AWS_REGION=ap-south-1
eb deploy
```

See `AWS_DYNAMODB_SETUP.md` before deploying with DynamoDB enabled.

## Production notes

The current app still stores candidate/employer/college demo accounts in browser localStorage. For a real production launch, move user accounts to Cognito or a backend database and move resumes to S3.
