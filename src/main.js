import { createApp } from "vue";
import { createPinia } from "pinia";
import App from "./App.vue";
import router from "./router";
import "./styles/index.css";
import { configureAuthorization } from "@/utils/request";
import { useUser } from "@/stores/user";
const pinia = createPinia();
const user = useUser(pinia);
configureAuthorization({
    authorize: () => user.authorize(),
    invalidate: () => user.invalidate(),
});
createApp(App).use(pinia).use(router).mount("#app");
