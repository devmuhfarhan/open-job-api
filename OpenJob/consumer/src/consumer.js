require('dotenv').config();
const amqp = require('amqplib');
const nodemailer = require('nodemailer');

const RABBITMQ_URL = process.env.RABBITMQ_URL || 'amqp://localhost';
const QUEUE_NAME = 'application:notification';

// Configure mail transport (Mailtrap for dev, or real SMTP for production)
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'sandbox.smtp.mailtrap.io',
  port: parseInt(process.env.SMTP_PORT || '2525'),
  auth: {
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
  },
});

async function sendEmail({ to, subject, text, html }) {
  const info = await transporter.sendMail({
    from: process.env.MAIL_FROM || '"OpenJob" <noreply@openjob.com>',
    to,
    subject,
    text,
    html,
  });
  console.log('[Consumer] Email sent:', info.messageId);
}

async function startConsumer() {
  let connection;

  try {
    console.log('[Consumer] Connecting to RabbitMQ at', RABBITMQ_URL);
    connection = await amqp.connect(RABBITMQ_URL);
    const channel = await connection.createChannel();

    await channel.assertQueue(QUEUE_NAME, { durable: true });
    channel.prefetch(1);

    console.log(`[Consumer] Waiting for messages in "${QUEUE_NAME}"...`);

    channel.consume(QUEUE_NAME, async (msg) => {
      if (!msg) return;

      try {
        const content = JSON.parse(msg.content.toString());
        console.log('[Consumer] Received message:', content);

        const { event, data } = content;

        if (event === 'application.created') {
          const { id, user_id, job_id, status } = data;

          // In a real system you'd fetch the user's email from DB
          // Here we simulate sending a notification
          const subject = 'Lamaran Pekerjaan Berhasil Dikirim';
          const text = `
Halo,

Lamaran Anda untuk pekerjaan dengan ID ${job_id} telah berhasil dikirim.
ID Lamaran: ${id}
Status: ${status}

Terima kasih telah menggunakan OpenJob!
          `.trim();

          const html = `
<h2>Lamaran Pekerjaan Berhasil!</h2>
<p>Halo,</p>
<p>Lamaran Anda untuk pekerjaan dengan ID <strong>${job_id}</strong> telah berhasil dikirim.</p>
<ul>
  <li><strong>ID Lamaran:</strong> ${id}</li>
  <li><strong>User ID:</strong> ${user_id}</li>
  <li><strong>Status:</strong> ${status}</li>
</ul>
<p>Terima kasih telah menggunakan <strong>OpenJob</strong>!</p>
          `.trim();

          // Simulate sending to the applicant (in prod, look up user's email)
          const recipientEmail = process.env.NOTIFY_EMAIL || 'applicant@example.com';

          await sendEmail({
            to: recipientEmail,
            subject,
            text,
            html,
          });
        } else {
          console.log('[Consumer] Unknown event type:', event);
        }

        channel.ack(msg);
      } catch (err) {
        console.error('[Consumer] Error processing message:', err.message);
        // Nack and don't requeue on permanent errors
        channel.nack(msg, false, false);
      }
    });

    // Graceful shutdown
    process.on('SIGINT', async () => {
      console.log('[Consumer] Shutting down...');
      await channel.close();
      await connection.close();
      process.exit(0);
    });
  } catch (error) {
    console.error('[Consumer] Failed to start:', error.message);
    // Retry after 5s
    setTimeout(startConsumer, 5000);
  }
}

startConsumer();
