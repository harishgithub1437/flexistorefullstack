<?php
// Load environment variables
$env = parse_ini_file(__DIR__ . '/.env');

// Import PHPMailer classes
use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

require 'vendor/autoload.php'; // Make sure to install PHPMailer via Composer

// Function to make API requests
function makeApiRequest($url, $data, $headers = []) {
    $ch = curl_init($url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POST, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
    curl_setopt($ch, CURLOPT_HTTPHEADER, array_merge([
        'Content-Type: application/json',
        'Accept: application/json'
    ], $headers));
    
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    
    return [
        'status' => $httpCode,
        'response' => json_decode($response, true)
    ];
}

// Function to validate input
function trim_input($data) {
    $data = trim($data);
    $data = stripslashes($data);
    $data = htmlspecialchars($data);
    return $data;
}

// Initialize response array
$response = [
    'success' => false,
    'message' => '',
    'errors' => []
];

try {
    // Validate required fields
    $required = ['fullName', 'email', 'mobile', 'message'];
    foreach ($required as $field) {
        if (empty($_POST[$field])) {
            $response['errors'][] = ucfirst($field) . ' is required';
        }
    }

    // If validation passes
    if (empty($response['errors'])) {
        // Sanitize input
        $formData = [
            'fullName' => trim_input($_POST['fullName']),
            'email' => filter_var(trim_input($_POST['email']), FILTER_SANITIZE_EMAIL),
            'mobile' => trim_input($_POST['mobile']),
            'company' => isset($_POST['company']) ? trim_input($_POST['company']) : '',
            'city' => isset($_POST['city']) ? trim_input($_POST['city']) : '',
            'country' => isset($_POST['country']) ? trim_input($_POST['country']) : '',
            'sellingType' => isset($_POST['sellingType']) ? trim_input($_POST['sellingType']) : '',
            'message' => trim_input($_POST['message'])
        ];

        // Send email using PHPMailer
        $mail = new PHPMailer(true);
        try {
            // Server settings
            $mail->isSMTP();
            $mail->Host = $env['SMTP_HOST'];
            $mail->SMTPAuth = true;
            $mail->Username = $env['SMTP_USERNAME'];
            $mail->Password = $env['SMTP_PASSWORD'];
            $mail->SMTPSecure = $env['SMTP_SECURE'];
            $mail->Port = $env['SMTP_PORT'];

            // Recipients
            $mail->setFrom($env['FROM_EMAIL'], $env['FROM_NAME']);
            $mail->addAddress($env['TO_EMAIL']);

            // Content
            $mail->isHTML(true);
            $mail->Subject = 'New Contact Form Submission';
            $mail->Body = "
                <h2>New Contact Form Submission</h2>
                <p><strong>Name:</strong> {$formData['fullName']}</p>
                <p><strong>Email:</strong> {$formData['email']}</p>
                <p><strong>Mobile:</strong> {$formData['mobile']}</p>
                <p><strong>Company:</strong> " . ($formData['company'] ?: 'Not provided') . "</p>
                <p><strong>City:</strong> " . ($formData['city'] ?: 'Not provided') . "</p>
                <p><strong>Country:</strong> " . ($formData['country'] ?: 'Not provided') . "</p>
                <p><strong>Selling Type:</strong> " . ($formData['sellingType'] ?: 'Not specified') . "</p>
                <h3>Message:</h3>
                <p>{$formData['message']}</p>
            ";

            $mail->send();
        } catch (Exception $e) {
            throw new Exception("Email could not be sent. Mailer Error: {$mail->ErrorInfo}");
        }

        // Send to TeleCRM
        $telecrmData = [
            'name' => $formData['fullName'],
            'email' => $formData['email'],
            'phone' => $formData['mobile'],
            'company' => $formData['company'],
            'city' => $formData['city'],
            'country' => $formData['country'],
            'message' => $formData['message'],
            'enterprise_id' => $env['TELECRM_ENTERPRISE_ID']
        ];

        $telecrmResponse = makeApiRequest(
            $env['TELECRM_API_URL'],
            $telecrmData,
            ['Authorization: Bearer ' . $env['TELECRM_TOKEN']]
        );

        if ($telecrmResponse['status'] !== 200) {
            // Log error but don't fail the request
            error_log("TeleCRM API Error: " . json_encode($telecrmResponse));
        }

        // Set success response
        $response['success'] = true;
        $response['message'] = 'Thank you for your message. We will get back to you soon!';
    }
} catch (Exception $e) {
    $response['message'] = 'An error occurred. Please try again later.';
    error_log("Contact Form Error: " . $e->getMessage());
}

// If it's an AJAX request, return JSON
if (!empty($_SERVER['HTTP_X_REQUESTED_WITH']) && strtolower($_SERVER['HTTP_X_REQUESTED_WITH']) == 'xmlhttprequest') {
    header('Content-Type: application/json');
    echo json_encode($response);
    exit;
}

// If it's a regular form submission, redirect
if ($response['success']) {
    header("Location: " . $env['REDIRECT_URL']);
} else {
    // Store errors in session and redirect back
    session_start();
    $_SESSION['form_errors'] = $response['errors'];
    $_SESSION['form_data'] = $_POST;
    header("Location: " . $_SERVER['HTTP_REFERER']);
}

exit;
