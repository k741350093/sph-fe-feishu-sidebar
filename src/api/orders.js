import request from "@/utils/request";

// 创建订单
export function createOrder(planId) {
    const data = { planId };
    return request({ url: "/orders", method: "post", data });
}

// 订单详情
export function getOrderDetail(orderNo) {
    return request({ url: `/orders/${orderNo}`, method: "get" });
}

// 发起支付，返回支付二维码
export function payOrder(orderNo) {
    return request({ url: `/orders/${orderNo}/pay`, method: "post", timeout: 30000 });
}

// 取消订单
export function cancelOrder(orderNo) {
    return request({ url: `/orders/${orderNo}/cancel`, method: "post", timeout: 30000 });
}
