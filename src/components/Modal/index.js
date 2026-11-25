import ModalComponent from './BaseModal.vue'
import { createApp, h } from 'vue'

const createModal = (options = {}) => {
    const container = document.createElement('div')
    document.body.appendChild(container)

    const app = createApp({
        render() {
            return h(ModalComponent, {
                ...options,
                modelValue: true,
                onCancel: (event) => {
                    options.onCancel?.(event)
                    app.unmount()
                    container.remove()
                },
                onConfirm: (event) => {
                    options.onConfirm?.(event)
                    app.unmount()
                    container.remove()
                }
            })
        }
    })

    return app.mount(container)
}

// API
export const Modal = {
    confirm(options) {
        return createModal({
            ...options,
        })
    }
}
