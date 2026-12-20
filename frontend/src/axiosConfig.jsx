
import axios from 'axios';

const axiosInstance = axios.create({
    baseURL:
        process.env.REACT_APP_API_URL ||
        'http://13.210.53.245:5001',

    headers: {
        'Content-Type': 'application/json'
    }
});

export default axiosInstance;
