/** 表格示例共享的模拟数据、类型和筛选选项 */

export type UserRole = "管理员" | "运营" | "开发" | "访客";
export type UserStatus = "启用" | "停用";

export interface TableUser {
	/** 稳定的唯一标识，用于表格 row-key 和跨分页多选 */
	id: number;
	name: string;
	email: string;
	role: UserRole;
	status: UserStatus;
	updatedAt: string;
}

export const roleOptions: UserRole[] = ["管理员", "运营", "开发", "访客"];

export const statusOptions: UserStatus[] = ["启用", "停用"];

/** 使用确定性的模拟数据，避免刷新页面后筛选和多选结果发生变化 */
export const tableUserList: TableUser[] = Array.from({ length: 96 }, (_, index) => {
	const id = index + 1;

	return {
		id,
		name: `用户${String(id).padStart(3, "0")}`,
		email: `user${id}@example.com`,
		role: roleOptions[index % roleOptions.length]!,
		status: index % 5 === 0 ? "停用" : "启用",
		updatedAt: `2026-12-${String((index % 20) + 1).padStart(2, "0")} 10:00:00`
	};
});
