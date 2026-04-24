require('dotenv').config();

const express = require('express');
const axios = require('axios');
const Razorpay = require('razorpay');
const bodyParser = require('body-parser');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const app = express();
const port = Number(process.env.PORT) || 3000;
const studentsFilePath = path.join(__dirname, 'students.json');

app.use('/webhook', bodyParser.raw({ type: 'application/json' }));
app.use(express.json());
app.use(express.static(path.join(__dirname)));

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/config', (req, res) => {
  res.json({
    razorpayKeyId: process.env.RAZORPAY_KEY_ID || ''
  });
});

app.post('/api/payment-success', async (req, res) => {
  const payload = {
    payment_id: req.body.payment_id,
    name: req.body.name,
    email: req.body.email,
    contact: req.body.contact,
    college_name: req.body.college_name
  };

  try {
    if (process.env.MAKE_WEBHOOK_URL) {
      await axios.post(process.env.MAKE_WEBHOOK_URL, payload);
    }
    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to forward payment details to Make.com'
    });
  }
});

function appendStudentRecord(record) {
  let students = [];

  if (fs.existsSync(studentsFilePath)) {
    const rawData = fs.readFileSync(studentsFilePath, 'utf8').trim();
    students = rawData ? JSON.parse(rawData) : [];
  }

  students.push(record);
  fs.writeFileSync(studentsFilePath, JSON.stringify(students, null, 2));
}

app.post('/webhook', (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';

  if (!signature || !webhookSecret) {
    return res.status(400).json({ error: 'Missing webhook signature or secret' });
  }

  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(req.body)
    .digest('hex');

  if (signature !== expectedSignature) {
    return res.status(401).json({ error: 'Invalid webhook signature' });
  }

  const event = JSON.parse(req.body.toString('utf8'));

  if (event.event === 'payment.captured') {
    const paymentEntity = event.payload && event.payload.payment && event.payload.payment.entity
      ? event.payload.payment.entity
      : {};

    appendStudentRecord({
      timestamp: new Date().toISOString(),
      payment_id: paymentEntity.id || '',
      name: paymentEntity.notes?.name || '',
      email: paymentEntity.email || '',
      phone: paymentEntity.contact || '',
      college: paymentEntity.notes?.college_name || ''
    });
  }

  return res.json({ received: true });
});

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || '',
  key_secret: process.env.RAZORPAY_KEY_SECRET || ''
});

app.locals.razorpay = razorpay;

app.listen(port, () => {
  console.log(`iManageWorks payment server running on port ${port}`);
});
