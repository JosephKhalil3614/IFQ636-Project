
import axios from 'axios';

const axiosInstance = axios.create({
    // All endpoints already include /api. NGINX routes them in production.
    baseURL: process.env.REACT_APP_API_URL ||
        (process.env.NODE_ENV === 'development' ? 'http://localhost:5001' : '/'),

    headers: {
        'Content-Type': 'application/json'
    }
});

export default axiosInstance;
