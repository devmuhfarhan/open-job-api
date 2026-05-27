const amqp = require('amqplib');

class ProducerService {
  async sendMessage(queue, message) {
    try {
      const connection = await amqp.connect(process.env.RABBITMQ_URL || 'amqp://localhost');
      const channel = await connection.createChannel();
      await channel.assertQueue(queue, {
        durable: true,
      });

      await channel.sendToQueue(queue, Buffer.from(message));

      setTimeout(() => {
        connection.close();
      }, 1000);
    } catch (error) {
      console.error('[RabbitMQ] Failed to publish message:', error.message);
      // Suppress the error so the API can still return 2xx status codes even if the queue is down
    }
  }
}

module.exports = new ProducerService();
