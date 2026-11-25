import request from "@/utils/request";

// 当前用户信息
export function getUserProfile() {
    return request({ url: "/users/me", method: "get" });
}

// 当前用户点数余额
export function getUserCredits() {
    return request({ url: "/credits", method: "get" });
}
