import { body, validationResult } from 'express-validator';

/**
 * Validation rules for contact form
 */
export const contactValidationRules = [
  // Full Name: Required, 2-50 chars, letters and spaces only
  body('full_name')
    .trim()
    .notEmpty().withMessage('Full name is required')
    .isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters')
    .matches(/^[A-Za-z\s]+$/).withMessage('Name can only contain letters and spaces'),

  // Email: Required, valid email format
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail(),

  // Phone Number: Required, 8-15 digits, can include +, -, (, )
  body('phone_number')
    .trim()
    .notEmpty().withMessage('Phone number is required')
    .matches(/^[+\d\s-()]{8,15}$/).withMessage('Please enter a valid phone number'),

  // Message: Optional, but if provided, must be 10-1000 chars
  body('message')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 10, max: 1000 }).withMessage('Message must be between 10 and 1000 characters')
];

/**
 * Middleware to handle validation errors
 */
export const validate = (req, res, next) => {
  const errors = validationResult(req);
  
  if (errors.isEmpty()) {
    return next();
  }
  
  // Format errors for consistent response
  const extractedErrors = [];
  errors.array().map(err => extractedErrors.push({ 
    field: err.path, 
    message: err.msg 
  }));

  return res.status(422).json({
    success: false,
    message: 'Validation failed',
    errors: extractedErrors
  });
};

/**
 * Validation rules specifically for quick contact form
 */
export const quickContactValidationRules = [
  // Full Name: Required, 2-50 chars, letters and spaces only
  body('full_name')
    .trim()
    .notEmpty().withMessage('Full name is required')
    .isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),

  // Email: Required, valid email format
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please enter a valid email address')
    .normalizeEmail(),

  // Phone Number: Required, 8-15 digits, can include +, -, (, )
  body('phone_number')
    .trim()
    .notEmpty().withMessage('Phone number is required')
    .matches(/^[+\d\s-()]{8,15}$/).withMessage('Please enter a valid phone number'),

  // Business Type: Required
  body('type')
    .notEmpty().withMessage('Business type is required')
];

/**
 * Combined validation middleware for contact form
 */
export const validateContactForm = [
  ...contactValidationRules,
  validate
];

/**
 * Combined validation middleware for quick contact form
 */
export const validateQuickContactForm = [
  ...quickContactValidationRules,
  validate
];
