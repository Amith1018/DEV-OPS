import api from './api';

export const contactService = {
  submitContact: (payload) => api.post('/contact', payload),
  subscribeNewsletter: (email) => api.post('/newsletter', { email }),
};

export default contactService;
