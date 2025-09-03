class PayMongoService {
  private secretKey: string;
  private baseUrl = 'https://api.paymongo.com/v1';

  constructor() {
    if (!process.env.PAYMONGO_SECRET_KEY) {
      throw new Error('PAYMONGO_SECRET_KEY is required');
    }
    this.secretKey = process.env.PAYMONGO_SECRET_KEY;
  }

  private getHeaders() {
    return {
      'Content-Type': 'application/json',
      'Authorization': `Basic ${Buffer.from(this.secretKey + ':').toString('base64')}`,
    };
  }

  // Create a payment intent for wallet deposits
  async createPaymentIntent(amount: number, currency: 'PHP' = 'PHP', description = 'Wallet Deposit') {
    try {
      const response = await fetch(`${this.baseUrl}/payment_intents`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          data: {
            attributes: {
              amount: Math.round(amount * 100), // PayMongo uses centavos
              payment_method_allowed: [
                'card',
                'paymaya',
                'gcash',
                'grab_pay',
                'billease',
                'dob',
                'dob_ubp',
                'brankas_landbank',
                'brankas_metrobank',
              ],
              payment_method_options: {
                card: {
                  request_three_d_secure: 'automatic'
                }
              },
              currency,
              description,
              statement_descriptor: 'Dadda',
            }
          }
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`PayMongo API Error: ${error.errors?.[0]?.detail || 'Unknown error'}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('PayMongo create payment intent error:', error);
      throw error;
    }
  }

  // Retrieve a payment intent
  async getPaymentIntent(paymentIntentId: string) {
    try {
      const response = await fetch(`${this.baseUrl}/payment_intents/${paymentIntentId}`, {
        method: 'GET',
        headers: this.getHeaders(),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`PayMongo API Error: ${error.errors?.[0]?.detail || 'Unknown error'}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('PayMongo get payment intent error:', error);
      throw error;
    }
  }

  // Create a payment method (for card payments)
  async createPaymentMethod(cardDetails: {
    number: string;
    exp_month: number;
    exp_year: number;
    cvc: string;
  }, billingDetails: {
    name: string;
    email: string;
    phone?: string;
  }) {
    try {
      const response = await fetch(`${this.baseUrl}/payment_methods`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          data: {
            attributes: {
              type: 'card',
              details: cardDetails,
              billing: billingDetails,
            }
          }
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`PayMongo API Error: ${error.errors?.[0]?.detail || 'Unknown error'}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('PayMongo create payment method error:', error);
      throw error;
    }
  }

  // Attach payment method to payment intent
  async attachPaymentMethod(paymentIntentId: string, paymentMethodId: string, returnUrl: string) {
    try {
      const response = await fetch(`${this.baseUrl}/payment_intents/${paymentIntentId}/attach`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          data: {
            attributes: {
              payment_method: paymentMethodId,
              return_url: returnUrl,
            }
          }
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`PayMongo API Error: ${error.errors?.[0]?.detail || 'Unknown error'}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('PayMongo attach payment method error:', error);
      throw error;
    }
  }

  // Process consultation payment (from escrow)
  async processConsultationPayment(
    professionalAccountId: string, 
    amount: number, 
    consultationId: string
  ) {
    // In a real implementation, this would transfer funds from escrow to professional
    // For now, we'll create a simple transfer record
    try {
      // This would typically use PayMongo's transfer API or a custom escrow system
      return {
        id: `transfer_${Date.now()}`,
        amount: Math.round(amount * 100),
        currency: 'PHP',
        status: 'succeeded',
        consultation_id: consultationId,
        recipient: professionalAccountId,
      };
    } catch (error) {
      console.error('PayMongo process consultation payment error:', error);
      throw error;
    }
  }

  // Create a refund
  async createRefund(paymentIntentId: string, amount?: number, reason = 'requested_by_customer') {
    try {
      const response = await fetch(`${this.baseUrl}/refunds`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          data: {
            attributes: {
              payment_intent: paymentIntentId,
              amount: amount ? Math.round(amount * 100) : undefined,
              reason,
            }
          }
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`PayMongo API Error: ${error.errors?.[0]?.detail || 'Unknown error'}`);
      }

      const result = await response.json();
      return result.data;
    } catch (error) {
      console.error('PayMongo create refund error:', error);
      throw error;
    }
  }

  // Webhook signature verification
  verifyWebhook(payload: string, signature: string, webhookSecret: string): boolean {
    const crypto = require('crypto');
    const computedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(payload)
      .digest('hex');
    
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(computedSignature)
    );
  }
}

export const payMongo = new PayMongoService();