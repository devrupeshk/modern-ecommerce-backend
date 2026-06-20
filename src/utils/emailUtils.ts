export interface SendEmailOptions {
  email: string;
  subject: string;
  message: string;
  html?: string;
}

export const sendEmail = async (options: SendEmailOptions): Promise<void> => {
  // In development, we simulate sending email by logging to console.
  // This makes it super easy to fetch token links directly from server stdout!
  console.log('==================================================');
  console.log(`SIMULATING EMAIL SENDING to: ${options.email}`);
  console.log(`Subject: ${options.subject}`);
  console.log(`Message:\n${options.message}`);
  if (options.html) {
    console.log(`HTML Version:\n${options.html}`);
  }
  console.log('==================================================');
};
