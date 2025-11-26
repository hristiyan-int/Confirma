/**
 * Email validation and handling utilities
 * Supports multiple email addresses for booking invitations
 */

export interface EmailValidationResult {
  isValid: boolean;
  email: string;
  error?: string;
}

export interface EmailListState {
  emails: string[];
  inputValue: string;
  errors: Map<string, string>;
}

/**
 * Validates a single email address using RFC 5322 compliant regex
 */
export function validateEmail(email: string): EmailValidationResult {
  const trimmedEmail = email.trim().toLowerCase();

  if (!trimmedEmail) {
    return {
      isValid: false,
      email: trimmedEmail,
      error: 'Имейлът не може да бъде празен'
    };
  }

  // RFC 5322 compliant email regex (simplified but robust)
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

  if (!emailRegex.test(trimmedEmail)) {
    return {
      isValid: false,
      email: trimmedEmail,
      error: 'Невалиден имейл формат'
    };
  }

  // Check for minimum domain requirements (at least one dot in domain)
  const [, domain] = trimmedEmail.split('@');
  if (!domain || !domain.includes('.')) {
    return {
      isValid: false,
      email: trimmedEmail,
      error: 'Невалиден домейн'
    };
  }

  // Check for reasonable length
  if (trimmedEmail.length > 254) {
    return {
      isValid: false,
      email: trimmedEmail,
      error: 'Имейлът е твърде дълъг'
    };
  }

  return {
    isValid: true,
    email: trimmedEmail
  };
}

/**
 * Validates multiple email addresses
 */
export function validateEmails(emails: string[]): EmailValidationResult[] {
  return emails.map(email => validateEmail(email));
}

/**
 * Checks if all emails in the list are valid
 */
export function areAllEmailsValid(emails: string[]): boolean {
  if (emails.length === 0) return false;
  return emails.every(email => validateEmail(email).isValid);
}

/**
 * Parse email input string that may contain multiple emails
 * Supports comma, semicolon, and space as separators
 */
export function parseEmailInput(input: string): string[] {
  if (!input.trim()) return [];

  // Split by common separators: comma, semicolon, space, newline
  const emails = input
    .split(/[,;\s\n]+/)
    .map(email => email.trim().toLowerCase())
    .filter(email => email.length > 0);

  // Remove duplicates while preserving order
  return [...new Set(emails)];
}

/**
 * Check if an email already exists in the list (case-insensitive)
 */
export function isDuplicateEmail(email: string, existingEmails: string[]): boolean {
  const normalizedEmail = email.trim().toLowerCase();
  return existingEmails.some(e => e.toLowerCase() === normalizedEmail);
}

/**
 * Add email to list if valid and not duplicate
 */
export function addEmailToList(
  email: string,
  existingEmails: string[]
): { success: boolean; emails: string[]; error?: string } {
  const validation = validateEmail(email);

  if (!validation.isValid) {
    return {
      success: false,
      emails: existingEmails,
      error: validation.error
    };
  }

  if (isDuplicateEmail(validation.email, existingEmails)) {
    return {
      success: false,
      emails: existingEmails,
      error: 'Този имейл вече е добавен'
    };
  }

  return {
    success: true,
    emails: [...existingEmails, validation.email]
  };
}

/**
 * Remove email from list by index
 */
export function removeEmailFromList(index: number, emails: string[]): string[] {
  return emails.filter((_, i) => i !== index);
}

/**
 * Format emails for display (comma-separated)
 */
export function formatEmailsForDisplay(emails: string[]): string {
  return emails.join(', ');
}

/**
 * Format emails for API submission
 */
export function formatEmailsForAPI(emails: string[]): string[] {
  return emails.map(email => email.trim().toLowerCase());
}

/**
 * Maximum number of invitee emails allowed
 */
export const MAX_INVITEE_EMAILS = 10;

/**
 * Check if more emails can be added
 */
export function canAddMoreEmails(currentCount: number): boolean {
  return currentCount < MAX_INVITEE_EMAILS;
}
