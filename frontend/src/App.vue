<script setup>
import Toast from "./components/common/Toast.vue";
import { useToast } from './composables/useToast';
const { toast, hideToast } = useToast()
</script>

<template>
  <Toast
      :show="toast.show"
      :message="toast.message"
      :type="toast.type"
      @close="hideToast()"
  />
  <router-view />
</template>
