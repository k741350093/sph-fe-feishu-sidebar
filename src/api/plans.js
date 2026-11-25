import request from "@/utils/request";

// 套餐列表
export function getPlanList() {
    return request({ url: "/plans", method: "get" });
}
