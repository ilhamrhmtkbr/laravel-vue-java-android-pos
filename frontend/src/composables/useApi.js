import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL,
    headers: {
        Accept: 'application/json'
    },
    withCredentials: true
})

// handling refresh token
let isRefreshing = false
let failedQueue = []

function processQueue(error, token = null) {
    failedQueue.forEach(({resolve, reject}) => {
        if (error) reject(error)
        else resolve(token)
    })
    failedQueue = []
}

// interceptor
api.interceptors.response.use(
    (res) => res,
    async (error) => {
        const original = error.config
        const endpointCantRefreshToken = [
            '/auth/login',
            '/auth/register',
            '/auth/refresh'
        ]

        if (endpointCantRefreshToken.some(path => original.uri.includes(path))){
            return Promise.reject(error)
        }

        // kalo bukan 401, atau sudah pernah retry -> reject
        if (error.response?.status !== 401 || original._retry){
            return Promise.reject(error)
        }

        // tandai biar tidak infinite loop
        original._retry = true

        if(isRefreshing){
            // Ada request lain yang juga 401 saat refresh sedang jalan
            // masuk ke antrian, tunggu token baru
            return new Promise((resolve, reject) => {
                failedQueue.push({resolve, reject})
            }).then(() => api(original)) // retry dengan cookie baru httpOnly
                .catch((err) => Promise.reject(err))
        }

        isRefreshing = true

        try{
            // request token baru
            await axios.post(`${import.meta.env.VITE_API_URL}/auth/refresh`, {}, {withCredentials: true})
            processQueue(null)
            return api(original) // retry request original
        } catch (refreshError) {
            // kalo token invalid expired
            processQueue(refreshError)
            return Promise.reject(refreshError)
        } finally {
            isRefreshing = true
        }
    }
)

// composable
export function useApi() {
    async function request(method, url, data = null, config = {}) {
        return await api({method, url, data, ...config})
    }

    return {
        get: (url, params = {}) => request('GET', url, null, {params}),
        post: (url, data) => request('POST', url, data),
        put: (url, data) => request('PUT', url, data),
        patch: (url, data) => request('PATCH', url, data),
        del: (url) => request('DELETE', url)
    }
}

export {api}