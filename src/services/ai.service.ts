import axios from 'axios';
import config from '../config/environment';
import { logger } from '../utils/logger';

export class AIService {
  private baseUrl: string;
  private apiKey: string;

  constructor() {
    this.baseUrl = config.aiServiceUrl;
    this.apiKey = config.aiServiceApiKey;
  }

  /**
   * Send a request to the AI service
   */
  async sendRequest(prompt: string, context: Record<string, any>): Promise<any> {
    try {
      const response = await axios.post(
        `${this.baseUrl}/generate`,
        {
          prompt,
          context,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 30000,
        }
      );

      return response.data;
    } catch (error: any) {
      logger.error('AI Service Error:', error.message);
      throw new Error(`AI service failed: ${error.message}`);
    }
  }

  /**
   * Check if AI action is allowed based on policy
   */
  async checkPolicy(policy: Record<string, any>, action: string): Promise<boolean> {
    // Implementation will be added later
    return true;
  }
}

export default new AIService();
