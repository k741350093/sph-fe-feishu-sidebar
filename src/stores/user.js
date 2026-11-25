import { defineStore } from "pinia";
import { ref } from "vue";
import { bitable } from "@lark-base-open/js-sdk";
import { login } from "@/api/auth";
import { getUserProfile, getUserCredits } from "@/api/user";

export const useUser = defineStore("user", () => {
  const user = ref(null);
  const balance = ref(null);
  const expireTime = ref(null);
  const token = ref("");
  let authorization = null;

  async function signIn() {
    user.value = null;
    balance.value = null;
    expireTime.value = null;
    const [tenantKey, baseUserId] = await Promise.all([
      bitable.bridge.getTenantKey(),
      bitable.bridge.getBaseUserId(),
    ]);
    if (!tenantKey?.trim() || !baseUserId?.trim())
      throw new Error("无法获取飞书身份，请在飞书多维表格插件中打开后重试");
    const credentials = { tenantKey, baseUserId };
    const result = await login(credentials);
    if (typeof result?.token !== "string" || !result.token.trim())
      throw new Error("免登授权响应缺少令牌");
    token.value = result.token;
  }

  async function authorize() {
    if (token.value) return token.value;
    // 并发请求共享一次登录，结束后允许重新授权。
    authorization ??= signIn().finally(() => {
      authorization = null;
    });
    await authorization;
    return token.value;
  }

  function invalidate() {
    token.value = "";
  }

  async function refresh() {
    const [profile, credits] = await Promise.all([
      getUserProfile(),
      getUserCredits(),
    ]);
    user.value = profile;
    balance.value = credits.balance;
    expireTime.value = credits.expireTime;
  }

  return { user, balance, expireTime, token, refresh, authorize, invalidate };
});
