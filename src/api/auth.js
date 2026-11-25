import request from "@/utils/request";

// 免登授权，用飞书身份换取令牌
export function login(credentials) {
    return request({ url: "/auth", method: "post", data: credentials });
}
