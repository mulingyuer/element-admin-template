/*
 * @Author: mulingyuer
 * @Date: 2026-12-20 18:16:27
 * @LastEditTime: 2026-12-20 18:22:39
 * @LastEditors: mulingyuer
 * @Description: 侧边栏菜单配置，数组顺序决定展示顺序，children 使用相同规则
 * @FilePath: \element-admin-template\src\layouts\components\admin\Aside\Menu\menus.ts
 * 怎么可能会有bug！！！
 */

export const menus: AdminApp.Menu[] = [
	{
		path: "/dashboard",
		title: "仪表盘",
		icon: "ri/dashboard-3-line"
	},
	{
		path: "/test",
		title: "测试页面",
		icon: "ri/flask-line",
		children: [
			{
				path: "/test/test1",
				title: "测试页面1",
				icon: "ri/flask-line"
			},
			{
				path: "/test/test2",
				title: "测试页面2",
				icon: "ri/flask-line"
			}
		]
	},
	{
		path: "/table/basic",
		title: "基础表格",
		icon: "ri/table-line"
	},
	{
		path: "/table/selection",
		title: "多选表格",
		icon: "ri/table-line"
	},
	{
		path: "/iframe",
		title: "iframe页面",
		icon: "ri/window-line",
		children: [
			{
				path: "/iframe/github",
				title: "github",
				icon: "ri/github-line"
			}
		]
	},
	{
		path: "https://github.com/mulingyuer/element-admin-template",
		title: "Github仓库",
		icon: "ri/github-fill"
	}
];

export default menus;
