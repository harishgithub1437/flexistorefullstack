import { Router } from 'express';
import { submitContactForm, submitQuickContact, healthCheck } from '../controllers/contactController.js';
import { validateContactForm, validateQuickContactForm } from '../middleware/validation.js';

const router = Router();

/**
 * @route   POST /api/contact
 * @desc    Submit contact form
 * @access  Public
 */
router.post('/', validateContactForm, submitContactForm);

/**
 * @route   POST /api/contact/quick
 * @desc    Submit quick contact form
 * @access  Public
 */
router.post('/quick', validateQuickContactForm, submitQuickContact);

/**
 * @route   GET /api/contact/health
 * @desc    Health check endpoint
 * @access  Public
 */
router.get('/health', healthCheck);

export default router;
