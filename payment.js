const payButton = document.querySelector("[data-pay-online]");
const paymentAmount = document.querySelector("[data-payment-amount]");
const paymentStatus = document.querySelector("[data-payment-status]");

let paymentConfig = null;

const setStatus = (message) => {
  if (paymentStatus) paymentStatus.textContent = message;
};

const formatInr = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(amount);

const loadPaymentConfig = async () => {
  try {
    const response = await fetch("/api/payments/config", { cache: "no-store" });
    paymentConfig = await response.json();

    if (paymentAmount) {
      paymentAmount.textContent = formatInr(paymentConfig.amountInr || 499);
    }

    if (!paymentConfig.enabled) {
      setStatus("Online gateway is not configured yet. Use the QR code payment option.");
      return;
    }

    if (payButton) payButton.disabled = false;
    setStatus("Razorpay checkout is ready for card, UPI, wallet, and netbanking payments.");
  } catch {
    if (paymentAmount) paymentAmount.textContent = formatInr(499);
    setStatus("Gateway status could not be checked. Use the QR code payment option.");
  }
};

const createOrder = async () => {
  const response = await fetch("/api/payments/order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({})
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "Could not start payment");
  }
  return data;
};

const verifyPayment = async (payment) => {
  const response = await fetch("/api/payments/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payment)
  });
  const data = await response.json();
  return response.ok && data.verified;
};

payButton?.addEventListener("click", async () => {
  if (!paymentConfig?.enabled || !window.Razorpay) {
    setStatus("Online gateway is not available. Use the QR code payment option.");
    return;
  }

  payButton.disabled = true;
  setStatus("Opening secure checkout...");

  try {
    const order = await createOrder();
    const checkout = new window.Razorpay({
      key: paymentConfig.keyId,
      amount: order.amount,
      currency: order.currency,
      name: "arkplacements",
      description: paymentConfig.description,
      order_id: order.id,
      theme: { color: "#0d7c78" },
      handler: async (response) => {
        setStatus("Verifying payment...");
        const verified = await verifyPayment(response);
        if (verified) {
          localStorage.setItem("arkCandidatePaymentStatus", "paid");
          setStatus("Payment verified. You can continue to your candidate profile.");
        } else {
          setStatus("Payment received but verification failed. Please contact support.");
        }
        payButton.disabled = false;
      },
      modal: {
        ondismiss: () => {
          setStatus("Payment was closed before completion.");
          payButton.disabled = false;
        }
      }
    });

    checkout.open();
  } catch (error) {
    setStatus(error.message || "Could not open payment gateway.");
    payButton.disabled = false;
  }
});

loadPaymentConfig();
