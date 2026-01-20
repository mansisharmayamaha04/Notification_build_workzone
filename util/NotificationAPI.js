const axios = require('axios');

const WORKZONE_CONFIG = {
    url: "https://clm-sl-ans-live-ans-service-api.cfapps.us10.hana.ondemand.com",
    tokenUrl: "https://8e4ae866trial.authentication.us10.hana.ondemand.com/oauth/token",
    clientId: "sb-6f8ca34b-6ef2-4ebc-947a-4abb1d544840!b579582|ans-business!b673",
    clientSecret: "bindingId$3c8B0N5nCIk8XfT2rE3tJSNfD1qTk8L3MwkNu_ubf8A="
};

const notificationEndpoint = "v2/Notification.svc";
const notificationTypesEndpoint = "v2/NotificationType.svc";

let cachedToken = null;
let tokenExpiry = 0;

async function getAuthToken() {
    if (cachedToken && Date.now() < tokenExpiry) {
        return cachedToken;
    }

    try {
        const params = new URLSearchParams();
        params.append('grant_type', 'client_credentials');
        params.append('client_id', WORKZONE_CONFIG.clientId);
        params.append('client_secret', WORKZONE_CONFIG.clientSecret);

        const response = await axios.post(WORKZONE_CONFIG.tokenUrl, params, {
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded'
            },
            proxy: false
        });

        cachedToken = response.data.access_token;
        tokenExpiry = Date.now() + ((response.data.expires_in - 60) * 1000);
        
        console.log('✓ OAuth token obtained');
        return cachedToken;
        
    } catch (error) {
        console.error('✗ Failed to get OAuth token:', error.response?.data || error.message);
        throw error;
    }
}

async function getCsrfTokenWithCookies(endpoint) {
    try {
        const token = await getAuthToken();
        const response = await axios.get(
            `${WORKZONE_CONFIG.url}/${endpoint}`,
            {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'x-csrf-token': 'fetch'
                },
                proxy: false
            }
        );
        
        const csrfToken = response.headers['x-csrf-token'];
        const cookies = response.headers['set-cookie'];
        
        console.log('✓ CSRF token obtained');
        return { csrfToken, cookies };
    } catch (error) {
        console.error('✗ Failed to get CSRF token:', error.response?.data || error.message);
        throw error;
    }
}

class NotificationService {

    static async getNotificationTypes() {
        try {
            const token = await getAuthToken();
            const response = await axios.get(
                `${WORKZONE_CONFIG.url}/${notificationTypesEndpoint}/NotificationTypes`,
                {
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Accept': 'application/json'
                    },
                    proxy: false
                }
            );
            console.log('✓ Notification types fetched');
            return response.data.d.results;
        } catch (error) {
            console.error('✗ Error getting notification types:', error.response?.data || error.message);
            throw error;
        }
    }

    static async postNotificationType(notificationType) {
        try {
            const token = await getAuthToken();
            const { csrfToken, cookies } = await getCsrfTokenWithCookies(notificationTypesEndpoint);
            
            const headers = {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'x-csrf-token': csrfToken
            };
            
            // Add cookies to maintain session
            if (cookies) {
                headers['Cookie'] = cookies.join('; ');
            }
            
            const response = await axios.post(
                `${WORKZONE_CONFIG.url}/${notificationTypesEndpoint}/NotificationTypes`,
                notificationType,
                {
                    headers: headers,
                    proxy: false
                }
            );
            console.log('✓ Notification type created');
            return response.data.d;
        } catch (error) {
            console.error('✗ Error creating notification type:', error.response?.data || error.message);
            if (error.response?.data) {
                console.error('Response data:', JSON.stringify(error.response.data, null, 2));
            }
            throw error;
        }
    }

    static async postNotification(notification) {
        try {
            const token = await getAuthToken();
            const { csrfToken, cookies } = await getCsrfTokenWithCookies(notificationEndpoint);
            
            const headers = {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json',
                'x-csrf-token': csrfToken
            };
            
            // Add cookies to maintain session
            if (cookies) {
                headers['Cookie'] = cookies.join('; ');
            }
            
            const response = await axios.post(
                `${WORKZONE_CONFIG.url}/${notificationEndpoint}/Notifications`,
                notification,
                {
                    headers: headers,
                    proxy: false
                }
            );
            console.log('✓ Notification sent');
            return response.data.d;
        } catch (error) {
            console.error('✗ Error sending notification:', error.response?.data || error.message);
            if (error.response?.data) {
                console.error('Response data:', JSON.stringify(error.response.data, null, 2));
            }
            throw error;
        }
    }
}

module.exports = { NotificationService };