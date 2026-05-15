# Payment Gateway Setup

The payment page supports Razorpay Checkout for online candidate payments and keeps the QR code as a fallback.

## Required Elastic Beanstalk Environment Properties

Set these in:

`Elastic Beanstalk > Environment > Configuration > Updates, monitoring, and logging > Environment properties`

```text
PAYMENT_GATEWAY = razorpay
RAZORPAY_KEY_ID = <your Razorpay key id>
RAZORPAY_KEY_SECRET = <your Razorpay key secret>
PAYMENT_AMOUNT_INR = 499
PAYMENT_DESCRIPTION = arkplacements candidate profile activation
```

Keep the secret key only in AWS environment properties. Do not put it in HTML, JavaScript, or GitHub.

## How It Works

- `payment.html` loads Razorpay Checkout.
- `payment.js` asks the server for payment config.
- `POST /api/payments/order` creates a Razorpay order from the backend.
- `POST /api/payments/verify` verifies Razorpay payment signature on the backend.

If Razorpay keys are missing, the page disables the online payment button and shows the QR payment option.

## Test Before Live

Use Razorpay test keys first. After the payment works end to end, replace them with live keys in Elastic Beanstalk.
