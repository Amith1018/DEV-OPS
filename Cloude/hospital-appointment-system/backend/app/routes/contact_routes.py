from flask import Blueprint, request, jsonify
import re

contact_bp = Blueprint('contact', __name__)

# In-memory storage for contact queries and newsletter subscriptions
# (Also logged to console for auditability)
contact_messages = []
newsletter_subscribers = set()

EMAIL_REGEX = r'^[\w\.-]+@[\w\.-]+\.\w+$'

@contact_bp.route('/contact', methods=['POST'])
def submit_contact():
    data = request.get_json() or {}
    full_name = data.get('full_name', '').strip()
    email = data.get('email', '').strip()
    phone = data.get('phone', '').strip()
    subject = data.get('subject', '').strip()
    message = data.get('message', '').strip()

    if not full_name:
        return jsonify({'success': False, 'message': 'Full name is required.'}), 400
    if not email or not re.match(EMAIL_REGEX, email):
        return jsonify({'success': False, 'message': 'A valid email address is required.'}), 400
    if not message:
        return jsonify({'success': False, 'message': 'Message content is required.'}), 400

    entry = {
        'id': len(contact_messages) + 1,
        'full_name': full_name,
        'email': email,
        'phone': phone,
        'subject': subject or 'General Inquiry',
        'message': message
    }
    contact_messages.append(entry)

    return jsonify({
        'success': True,
        'message': f'Thank you {full_name}, your message has been received. Our support team will get in touch shortly.'
    }), 200


@contact_bp.route('/newsletter', methods=['POST'])
def subscribe_newsletter():
    data = request.get_json() or {}
    email = data.get('email', '').strip().lower()

    if not email or not re.match(EMAIL_REGEX, email):
        return jsonify({'success': False, 'message': 'Please provide a valid email address.'}), 400

    if email in newsletter_subscribers:
        return jsonify({
            'success': True,
            'message': 'You are already subscribed to CarePulse Health Updates.'
        }), 200

    newsletter_subscribers.add(email)
    return jsonify({
        'success': True,
        'message': 'Thank you for subscribing to CarePulse Health Updates.'
    }), 200
