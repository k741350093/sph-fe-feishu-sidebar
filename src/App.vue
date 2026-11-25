<script setup>
import { message } from "@/components/Message";
import { RouterView } from "vue-router";
import { useUser } from "@/stores/user";
import { onMounted } from "vue";
const user = useUser();
async function load() {
  try {
    await user.authorize();
  } catch (e) {
    message.error(e instanceof Error ? e.message : "授权登录失败，请重试");
  }
}
onMounted(load);
</script>
<template>
  <header v-if="$route.name === 'home'" class="header">
    <h1 class="title">视频号数据助手</h1>
  </header>
  <RouterView />
</template>

<style scoped>
.header {
  background-color: #000;
  height: 80px;
  text-align: center;
  line-height: 80px;
}

.title {
  color: #fff;
}
</style>
