import { expect, type APIRequestContext, type Browser, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { CurrentUser } from '../../packages/shared/src/index.js';
import { apiBase } from './admin-fixtures';

export const demoPassword = 'qinghe-demo-2026';
export type DemoRole = 'admin' | 'QH-001' | 'QH-002' | 'QH-003' | 'public';
export type DemoIds = {
  todayTaskId: string;
  managerRecordId: string;
  chatInspectionId: string;
  reviewTaskId: string;
};

export const demoSites = [
  { code: 'QH-001', name: '梧桐路店', manager: '陈晓宁', login: 'chen.xiaoning' },
  { code: 'QH-002', name: '桂花巷店', manager: '周雨晴', login: 'zhou.yuqing' },
  { code: 'QH-003', name: '南湖店', manager: '林嘉言', login: 'lin.jiayan' },
] as const;

export const demoStandards = [
  { name: '货架陈列与缺货', prompt: '看可售商品、连续空位、价签和端面整齐度' },
  { name: '冷柜与设备卫生', prompt: '看商品排列、门封完整、冷凝水与设备表面' },
  { name: '通道与地面安全', prompt: '看通道是否畅通、地面是否湿滑、警示牌是否到位' },
  { name: '消防设施可用', prompt: '看器材可见且可取用，通道无堆物遮挡' },
] as const;

type DemoItem = { title: string; minPhotoCount: number; critical?: boolean; criteria: string };
export const demoTemplates: {
  name: string;
  standard: string | null;
  items: DemoItem[];
}[] = [
  {
    name: '开店与安全巡查',
    standard: '消防设施可用',
    items: [
      { title: '门面', minPhotoCount: 1, criteria: '拍清门头与入口，确认招牌完好、门前无堆物。' },
      { title: '消防通道', minPhotoCount: 1, critical: true, criteria: '拍清通道全貌，确认无堆物遮挡、宽度可通行。' },
      { title: '设备开机', minPhotoCount: 1, criteria: '拍清设备面板，确认正常运行、无故障提示。' },
    ],
  },
  {
    name: '货架与冷柜巡查',
    standard: '冷柜与设备卫生',
    items: [
      { title: '货架补货', minPhotoCount: 1, criteria: '拍清货架正面，确认商品补齐、价签对应、无连续空位。' },
      { title: '冷柜陈列', minPhotoCount: 2, criteria: '拍清正面与另一处冷藏陈列，确认商品摆放整齐。' },
      { title: '门封', minPhotoCount: 1, criteria: '拍清门封边缘，确认密合、无破损。' },
    ],
  },
  {
    name: '午间运营',
    standard: '通道与地面安全',
    items: [
      { title: '货架补货', minPhotoCount: 1, criteria: '拍清货架正面，确认商品补齐、价签对应、无连续空位。' },
      { title: '仓储通道', minPhotoCount: 1, criteria: '拍清仓储通道，确认货箱不占用通道。' },
      { title: '清洁警示', minPhotoCount: 1, criteria: '拍清清洁作业区，确认警示牌已放置。' },
      { title: '洗手台清洁', minPhotoCount: 1, criteria: '拍清洗手台与镜面，确认无污渍、无水垢。' },
    ],
  },
  {
    name: '环境卫生',
    standard: '通道与地面安全',
    items: [
      { title: '顾客通道', minPhotoCount: 1, criteria: '拍清顾客通道，确认畅通、地面干燥、警示牌到位。' },
      { title: '洗手台', minPhotoCount: 1, criteria: '拍清洗手台整体，确认台面无积水、用品齐全。' },
      { title: '湿滑地面提示', minPhotoCount: 1, criteria: '拍清湿滑区域与警示牌，确认已放置提示。' },
    ],
  },
  {
    name: '门店形象',
    standard: null,
    items: [
      { title: '门头招牌', minPhotoCount: 1, criteria: '拍清门头招牌，确认完好、清洁、亮灯正常。' },
      { title: '入口清洁', minPhotoCount: 1, criteria: '拍清入口地面与门帘，确认无垃圾、无污渍。' },
    ],
  },
  {
    name: '仓储与备货',
    standard: '通道与地面安全',
    items: [
      { title: '仓储通道', minPhotoCount: 1, criteria: '拍清仓储通道，确认货箱不占用通道。' },
      { title: '备货陈列', minPhotoCount: 1, criteria: '拍清备货区货架，确认备货充足、分类摆放。' },
    ],
  },
  {
    name: '闭店检查',
    standard: '消防设施可用',
    items: [
      { title: '消防设备', minPhotoCount: 1, critical: true, criteria: '拍清灭火器与消防栓，确认器材可见、压力正常、可取用。' },
      { title: '电源关闭', minPhotoCount: 1, criteria: '拍清电源总闸与设备开关，确认非必要电源已关闭。' },
      { title: '门窗锁闭', minPhotoCount: 1, criteria: '拍清门窗锁具，确认全部锁闭。' },
      { title: '垃圾清运', minPhotoCount: 1, criteria: '拍清垃圾存放点，确认已清运、无满溢。' },
    ],
  },
];

type Window = { name: string; template: string; startsAt: string; endsAt: string };
export const dailyWindows: Window[] = [
  { name: '开店检查', template: '开店与安全巡查', startsAt: '07:30', endsAt: '08:00' },
  { name: '上午货架巡检', template: '货架与冷柜巡查', startsAt: '09:00', endsAt: '09:30' },
  { name: '午间运营巡检', template: '午间运营', startsAt: '11:30', endsAt: '13:00' },
  { name: '客区清洁巡检', template: '环境卫生', startsAt: '13:00', endsAt: '14:00' },
  { name: '下午冷柜巡检', template: '货架与冷柜巡查', startsAt: '14:30', endsAt: '16:00' },
  { name: '备货巡检', template: '仓储与备货', startsAt: '16:30', endsAt: '17:00' },
  { name: '闭店检查', template: '闭店检查', startsAt: '20:30', endsAt: '21:00' },
];
export const earlyWindows: Window[] = [
  { name: '开店检查', template: '开店与安全巡查', startsAt: '07:30', endsAt: '08:00' },
  { name: '门面陈列检查', template: '门店形象', startsAt: '08:30', endsAt: '09:00' },
  { name: '货架补货巡检', template: '货架与冷柜巡查', startsAt: '10:00', endsAt: '10:30' },
  { name: '午间运营巡检', template: '午间运营', startsAt: '11:30', endsAt: '13:00' },
  { name: '客区清洁巡检', template: '环境卫生', startsAt: '13:00', endsAt: '14:00' },
  { name: '下午冷柜巡检', template: '货架与冷柜巡查', startsAt: '14:30', endsAt: '16:00' },
  { name: '闭店检查', template: '闭店检查', startsAt: '20:30', endsAt: '21:00' },
];

export function loginName(role: DemoRole, suffix = '') {
  if (role === 'admin') return `hq.xujiacheng${suffix}@example.test`;
  const site = demoSites.find((entry) => entry.code === role);
  if (!site) throw new Error(`未知演示角色：${role}`);
  return `${site.login}${suffix}@example.test`;
}

export type DemoContext = {
  request: APIRequestContext;
  role: DemoRole;
  orgId: string;
  siteIds: Record<string, string>;
  templateIds: Record<string, string>;
  userIds: Record<string, string>;
};

export async function json<T>(request: APIRequestContext, route: string): Promise<T> {
  const response = await request.get(`${apiBase}${route}`);
  expect(response.status(), route).toBe(200);
  return response.json();
}

export async function send(
  request: APIRequestContext,
  method: 'post' | 'put' | 'patch' | 'delete',
  route: string,
  data?: unknown,
  expected = 200,
) {
  const response = await request[method](`${apiBase}${route}`, data === undefined ? {} : { data });
  expect(response.status(), `${method.toUpperCase()} ${route}`).toBe(expected);
  return response;
}

// The demo clock only moves forward, so every event owns its own timestamp.
export class DemoClock {
  private last = 0;
  constructor(private readonly request: APIRequestContext) {}
  async at(day: string, time: string, second = 0) {
    const [hour, minute] = time.split(':');
    const stamp = `${day}T${hour}:${minute}:${String(second).padStart(2, '0')}+08:00`;
    const ms = Date.parse(stamp);
    if (ms <= this.last) throw new Error(`演示时钟必须前进：${stamp}`);
    this.last = ms;
    await send(this.request, 'post', '/testing/clock', { at: stamp });
  }
  async advance(milliseconds: number) {
    this.last += milliseconds;
    await send(this.request, 'post', '/testing/clock', { advanceMs: milliseconds });
  }
  async tick(orgId: string) {
    await send(this.request, 'post', '/testing/clock/tick', { orgId });
  }
}

export async function photo(name: string) {
  const buffer = await readFile(path.resolve('.visual/demo-photos', name));
  return { name, mimeType: 'image/jpeg', buffer };
}

export async function createDemoOrg(browser: Browser, suffix = '') {
  const context = await browser.newContext();
  const request = context.request;
  const email = loginName('admin', suffix);
  await send(request, 'post', '/auth/registration-code', { email }, 201);
  const mailbox = await request.get(`${apiBase}/testing/mailbox`, { params: { recipient: email } });
  expect(mailbox.status()).toBe(200);
  const { code } = await mailbox.json();
  const created = await send(request, 'post', '/orgs', {
    orgName: '青禾便利',
    timezone: 'Asia/Shanghai',
    adminName: '许嘉诚',
    email,
    verificationCode: code,
    password: demoPassword,
  }, 201);
  const org = (await created.json()).org as { id: string };
  const siteIds: Record<string, string> = {};
  for (const site of demoSites)
    siteIds[site.code] = (await (await send(request, 'post', '/admin/sites', site, 201)).json()).id;
  const userIds: Record<string, string> = {};
  for (const site of demoSites) {
    const user = await send(request, 'post', '/admin/users', {
      loginName: loginName(site.code, suffix),
      displayName: site.manager,
      role: 'store_manager',
      siteId: siteIds[site.code],
      password: demoPassword,
    }, 201);
    userIds[site.code] = (await user.json()).id;
  }
  const standards: Record<string, string> = {};
  for (const standard of demoStandards)
    standards[standard.name] = (await (await send(request, 'post', '/admin/ai-standards', standard, 201)).json()).id;
  const templateIds: Record<string, string> = {};
  for (const template of demoTemplates) {
    const body = {
      name: template.name,
      aiEnabled: template.standard !== null,
      aiStandardId: template.standard === null ? null : standards[template.standard],
      items: template.items.map((item) => ({
        title: item.title,
        minPhotoCount: item.minPhotoCount,
        acceptanceCriteria: item.criteria,
        critical: item.critical ?? false,
      })),
    };
    templateIds[template.name] = (await (await send(request, 'post', '/admin/templates', body, 201)).json()).id;
  }
  return { context, request, role: 'admin' as DemoRole, orgId: org.id, siteIds, templateIds, userIds };
}

export async function assignSchedules(demo: DemoContext) {
  const plan = (name: string, windows: Window[]) => ({
    name,
    days: Array.from({ length: 7 }, (_, index) => ({
      weekday: index + 1,
      enabled: true,
      tasks: windows.map((window) => ({
        templateId: demo.templateIds[window.template],
        startsAt: window.startsAt,
        endsAt: window.endsAt,
        name: window.name,
      })),
    })),
  });
  const daily = await (await send(demo.request, 'post', '/admin/schedules', plan('日常七时窗', dailyWindows), 201)).json();
  const early = await (await send(demo.request, 'post', '/admin/schedules', plan('早班延长巡检', earlyWindows), 201)).json();
  await send(demo.request, 'put', '/admin/site-schedules', {
    siteIds: [demo.siteIds['QH-001'], demo.siteIds['QH-003']],
    scheduleId: daily.id,
  });
  await send(demo.request, 'put', '/admin/site-schedules', {
    siteIds: [demo.siteIds['QH-002']],
    scheduleId: early.id,
  });
  await send(demo.request, 'post', '/admin/site-schedules/skips', {
    siteIds: [demo.siteIds['QH-001']],
    startsOn: '2026-12-24',
    endsOn: '2026-12-25',
    note: '圣诞节停业',
  }, 201);
  return { daily: daily.id as string, early: early.id as string };
}

// New store managers must replace the initial password before any business call.
export async function managerSession(browser: Browser, role: DemoRole, suffix = '') {
  const context = await browser.newContext();
  const request = context.request;
  const name = loginName(role, suffix);
  await send(request, 'post', '/auth/session', { loginName: name, password: demoPassword }, 201);
  await send(request, 'post', '/me/password', {
    currentPassword: demoPassword,
    newPassword: demoPassword + '-ok',
  }, 204);
  await send(request, 'post', '/auth/session', {
    loginName: name,
    password: demoPassword + '-ok',
  }, 201);
  return { context, request };
}

export async function setDemoRole(page: Page, role: DemoRole, suffix = '') {
  expect((await page.request.delete(`${apiBase}/auth/session`)).status()).toBe(204);
  if (role === 'public') return;
  await page.goto('/');
  await page.getByLabel('登录名', { exact: true }).fill(loginName(role, suffix), { timeout: 60_000 });
  await page.getByLabel('密码', { exact: true }).fill(
    role === 'admin' ? demoPassword : demoPassword + '-ok',
  );
  const login = page.waitForResponse(
    (response) => response.url() === `${apiBase}/auth/session` && response.request().method() === 'POST',
  );
  await page.getByTestId('login-button').click();
  expect((await login).status()).toBe(201);
  const me = await json<CurrentUser>(page.request, '/me');
  expect(me.org.name).toBe('青禾便利');
  expect(me.role).toBe(role === 'admin' ? 'admin' : 'store_manager');
  expect(me.site?.code ?? null).toBe(role === 'admin' ? null : role);
}

export async function assertDemoRole(page: Page, role: DemoRole, suffix = '') {
  const response = await page.request.get(`${apiBase}/me`);
  expect(response.status()).toBe(role === 'public' ? 401 : 200);
  if (role === 'public') return;
  const user: CurrentUser = await response.json();
  expect(user.loginName).toBe(loginName(role, suffix));
}
