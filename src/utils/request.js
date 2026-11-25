import axios from "axios";
let authorizeRequest = null;
let invalidateAuthorization = null;

// 认证状态由业务层持有，这里只注入两个能力：
// authorize 确保已登录并返回令牌，invalidate 在令牌失效时清空登录态。
export function configureAuthorization({ authorize, invalidate }) {
    authorizeRequest = authorize;
    invalidateAuthorization = invalidate;
}

// 创建axios实例
const request = axios.create({
    baseURL: import.meta.env.DEV ? "/api" : 'https://api.bigbrain.work/sph/api',
    timeout: 300000,
    headers: {
        'Content-Type': 'application/json'
    }
})

request.interceptors.request.use(async (config) => {
    if (config.url === "/auth") return config;
    if (!authorizeRequest)
        throw new Error("免登初始化尚未完成");
    const token = await authorizeRequest();
    config.headers.Authorization = `Bearer ${token}`;
    return config;
});

request.interceptors.response.use((response) => {
    const body = response.data;
    if (body?.code !== 0)
        throw new Error(body?.message || "请求失败");
    return body?.data;
}, (error) => {
    if (!axios.isAxiosError(error))
        return Promise.reject(error);
    if (error.response?.status === 401)
        invalidateAuthorization?.();
    return Promise.reject(new Error(error.response?.data?.message ||
        (error.code === "ECONNABORTED"
            ? "请求超时，请重试"
            : "无法连接服务，请确认后端已启动")));
});

export default request;
