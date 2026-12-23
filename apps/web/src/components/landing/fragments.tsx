import { useState } from 'react';
import {
  Bell,
  Camera,
  Check,
  ClipboardList,
  Clock,
  RotateCcw,
  TriangleAlert,
  User,
} from 'lucide-react';
import { ReviewScoreRing } from '@/components/console/review-score-ring';
import { StatusTag, type StatusTone } from '@/components/console/status-tag';
import { BrandMark } from '@/components/brand-mark';
import {
  demoItems,
  demoSites,
  demoTask,
  demoToday,
  demoTotals,
  demoVerdicts,
} from './demo-data';

function clock(value: string) {
  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'Asia/Shanghai',
  }).format(new Date(value));
}

/** 首屏：一张判定完成的巡检单，环、条目、AI 理由都来自同一份数据。 */
export function ReviewSheetFragment() {
  const [playing, setPlaying] = useState(true);
  const passed = demoItems.filter((item) => item.result === 'pass').length;
  return (
    <div data-ui className="fw-landing-ui fw-landing-sheet">
      <div className="fw-landing-sheet__head">
        <div className="min-w-0">
          <p className="fw-landing-sheet__site">{demoTask.site.name}</p>
          <p className="fw-landing-sheet__title">{demoTask.name}</p>
          <p className="fw-landing-sheet__meta">
            {demoTask.templateName} · 07:30–09:00 · {demoItems.length} 项
          </p>
        </div>
        <StatusTag tone="success">已通过</StatusTag>
      </div>
      <div className="fw-landing-sheet__body">
        <div className="fw-landing-sheet__ring">
          <ReviewScoreRing
            task={demoTask}
            playing={playing}
            onPlaybackEnd={() => setPlaying(false)}
          />
          <p>
            {passed} / {demoItems.length} 项通过
          </p>
        </div>
        <ol className="fw-landing-sheet__items">
          {demoItems.map((item, index) => (
            <li key={item.title}>
              <div className="fw-landing-sheet__item-head">
                <span>
                  {index + 1}. {item.title}
                  {item.critical ? ' · 严重项' : ''}
                </span>
                <StatusTag tone="success">通过</StatusTag>
              </div>
              <p className="fw-landing-sheet__item-meta">
                {item.uploadedByName} · 上传于 {clock(item.uploadedAt)} ·
                自评合格
              </p>
              <p className="fw-landing-sheet__reason">AI：{item.aiReason}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

const todayTone: Record<(typeof demoToday)[number]['status'], StatusTone> = {
  已完成: 'success',
  进行中: 'primary',
  未开始: 'neutral',
};

/** 店长手机端今日待巡，屏幕内容即 App 的今日页。 */
export function PhoneTodayFragment() {
  return (
    <div data-ui className="fw-landing-ui fw-landing-phone" aria-hidden="true">
      <div className="fw-landing-phone__screen">
        <div className="fw-landing-phone__status">
          <span>9:41</span>
          <span className="fw-landing-phone__island" />
          <span className="fw-landing-phone__signal">
            <i />
            <i />
            <i />
          </span>
        </div>
        <div className="fw-landing-phone__brand">
          <BrandMark size={22} />
          <div>
            <p className="fw-landing-phone__store">示例咖啡 · 南山店</p>
            <p className="fw-landing-phone__who">陈晓 · 12月3日 周四</p>
          </div>
        </div>
        <p className="fw-landing-phone__heading">今日待巡</p>
        <div className="fw-landing-phone__summary">
          <span>已完成 1</span>
          <span>进行中 1</span>
          <span>未开始 1</span>
        </div>
        <ul className="fw-landing-phone__tasks">
          {demoToday.map((task) => (
            <li key={task.name}>
              <div>
                <p className="fw-landing-phone__task">{task.name}</p>
                <p className="fw-landing-phone__sub">
                  {task.template} · {task.window}
                </p>
              </div>
              <StatusTag tone={todayTone[task.status]}>{task.status}</StatusTag>
            </li>
          ))}
        </ul>
        <div className="fw-landing-phone__item">
          <p className="fw-landing-phone__task">2. 原料存放 · 严重项</p>
          <p className="fw-landing-phone__sub">
            至少 1 张照片 · 原料容器加盖，标签清晰
          </p>
          <div className="fw-landing-phone__assess">
            <span data-active="true">自评合格</span>
            <span>自评不合格</span>
          </div>
          <span className="fw-landing-phone__shoot">
            <Camera aria-hidden="true" />
            拍照上传
          </span>
        </div>
        <nav className="fw-landing-phone__tabs">
          <span data-active="true">
            <ClipboardList />
            今日待巡
          </span>
          <span>
            <Clock />
            记录
          </span>
          <span>
            <Bell />
            通知
          </span>
          <span>
            <User />
            我的
          </span>
        </nav>
        <span className="fw-landing-phone__home" />
      </div>
    </div>
  );
}

const verdictIcon = {
  pass: Check,
  rework: RotateCcw,
  fail: TriangleAlert,
} as const;

const verdictTone: Record<(typeof demoVerdicts)[number]['result'], StatusTone> =
  {
    pass: 'success',
    rework: 'warning',
    fail: 'danger',
  };

/** AI 的三种结论，各一张条目单。 */
export function VerdictFragment({
  verdict,
}: {
  verdict: (typeof demoVerdicts)[number];
}) {
  const Icon = verdictIcon[verdict.result];
  return (
    <div
      data-ui
      data-result={verdict.result}
      className="fw-landing-ui fw-landing-verdict"
    >
      <div className="fw-landing-verdict__head">
        <span className="fw-landing-verdict__title">{verdict.title}</span>
        <StatusTag tone={verdictTone[verdict.result]}>
          <Icon aria-hidden="true" />
          {verdict.label}
        </StatusTag>
      </div>
      <p className="fw-landing-verdict__meta">{verdict.self} · AI 审核</p>
      <p className="fw-landing-verdict__reason">{verdict.reason}</p>
    </div>
  );
}

/** 管理员看板：本周门店表，合计行由各店数字相加。 */
export function DashboardFragment() {
  return (
    <div data-ui className="fw-landing-ui fw-landing-board">
      <div className="fw-landing-board__head">
        <p className="fw-landing-board__title">总部看板 · 本周</p>
        <div className="fw-landing-board__kpis">
          <div>
            <span>完成率</span>
            <strong>{demoTotals.completion}%</strong>
          </div>
          <div>
            <span>应完成</span>
            <strong>{demoTotals.due}</strong>
          </div>
          <div>
            <span>逾期</span>
            <strong data-alert="true">{demoTotals.overdue}</strong>
          </div>
        </div>
      </div>
      <table className="fw-landing-board__table">
        <thead>
          <tr>
            <th scope="col">门店</th>
            <th scope="col">完成率</th>
            <th scope="col">逾期</th>
            <th scope="col">自检准确率</th>
            <th scope="col">平均分</th>
          </tr>
        </thead>
        <tbody>
          {demoSites.map((site) => (
            <tr key={site.name} data-low={site.score < 70 || undefined}>
              <th scope="row">{site.name}</th>
              <td>
                <span className="fw-landing-board__bar">
                  <span style={{ width: `${site.completion}%` }} />
                </span>
                {site.completion}%
              </td>
              <td>{site.overdue}</td>
              <td>{site.selfCheck}%</td>
              <td>{site.score}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="fw-landing-board__foot">
        <Clock aria-hidden="true" />
        罗湖万象店本周逾期 5 次，平均分 67，低于其余四店。
      </p>
    </div>
  );
}
