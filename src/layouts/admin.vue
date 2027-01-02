<!--
 * @Author: mulingyuer
 * @Date: 2026-04-11 16:54:15
 * @LastEditTime: 2027-01-01 17:46:02
 * @LastEditors: mulingyuer
 * @Description: admin布局
 * @FilePath: \element-admin-template\src\layouts\admin.vue
 * 怎么可能会有bug！！！
-->
<template>
	<el-container class="admin-layout">
		<Aside />
		<el-container direction="vertical">
			<Header />
			<NavTab />
			<Main />
		</el-container>
	</el-container>
</template>

<script setup lang="ts">
import Aside from "@/components/layout/admin/aside/index.vue";
import Header from "@/components/layout/admin/header/index.vue";
import Main from "@/components/layout/admin/main/index.vue";
import NavTab from "@/components/layout/admin/nav-tab/index.vue";
</script>

<style lang="scss" scoped>
.admin-layout {
	min-height: 100vh;
	min-height: 100dvh;
	background-color: var(--el-bg-color-page);
}
</style>
