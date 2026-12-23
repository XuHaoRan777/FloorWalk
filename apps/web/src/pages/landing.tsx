import { Link } from '@tanstack/react-router';
import { ArrowRight } from 'lucide-react';
import { APP_NAME } from '@libs/shared';
import { Button } from '@/components/ui/button';
import { BrandMark } from '@/components/brand-mark';
import {
  DashboardFragment,
  PhoneTodayFragment,
  ReviewSheetFragment,
  VerdictFragment,
} from '@/components/landing/fragments';
import { demoVerdicts } from '@/components/landing/demo-data';
import { useReveal } from '@/components/landing/use-reveal';
import { StageBackdrop } from '@/components/landing/backdrop';
import '../styles/landing.css';

const scheduleFacts = [
  {
    title: '按周循环的日程',
    body: '每天是一张任务表，任务是「模板 + 时间窗」。一家店一天排几次、排哪个模板，由管理员定。',
  },
  {
    title: '跳过日期',
    body: '节假日或闭店装修，给一家或几家门店设一段跳过区间，这些天不生成任务。',
  },
  {
    title: '快捷配置',
    body: '咖啡店、餐馆、花店三套模板，带检查项、验收要点和一份 AI 审核标准，点一下就能用。',
  },
];

const rules = [
  {
    q: '分数怎么算？',
    a: '通过的条目数 ÷ 总条目数 × 100。不合格和截止时没交的「未完成」扣一样的分。',
  },
  {
    q: '什么情况整单不通过？',
    a: '任一严重项不合格，或不合格条目达到一半。所有模板用同一条规则。',
  },
  {
    q: '逾期算完成吗？',
    a: '不算。完成率只数截止前交齐的任务，逾期单独计数，避免拖到最后再补。',
  },
  {
    q: 'AI 判错了怎么办？',
    a: '管理员可以随时改判，分数和整单结论跟着重算。每次改判记录谁、何时、从什么改成什么，并通知本店店长。',
  },
  {
    q: '照片能用相册里的旧图吗？',
    a: '巡检照片只能现场用相机拍，审核页显示每张照片的上传时间。聊天里发图可以用相册，不算巡检证据。',
  },
  {
    q: '适合多大的商家？',
    a: '20 家门店以内的连锁。只有商家管理员和店长两种角色，一家店可以有多位店长，任务归门店不归个人。',
  },
];

export function LandingPage() {
  const root = useReveal<HTMLDivElement>();
  return (
    <div ref={root} className="fw-landing fw-web-next">
      <header className="fw-landing__bar">
        <Link to="/" className="fw-landing__brand">
          <BrandMark size={26} />
          {APP_NAME}
        </Link>
        <nav className="fw-landing__nav" aria-label="页面导航">
          <a href="#flow">怎么用</a>
          <a href="#review">AI 审核</a>
          <a href="#board">看板</a>
          <a href="#rules">规则</a>
        </nav>
        <div className="fw-landing__account">
          <Button variant="ghost" asChild>
            <Link to="/login">登录</Link>
          </Button>
          <Button asChild>
            <Link to="/register">注册商家</Link>
          </Button>
        </div>
      </header>

      <main>
        <section className="fw-landing-hero" aria-labelledby="fw-landing-title">
          <div className="fw-landing-hero__copy" data-reveal>
            <h1 id="fw-landing-title">
              <span>门店巡检，</span>
              <span>逐条落实</span>
            </h1>
            <p className="fw-landing-hero__lead">
              给中小连锁门店用的巡检系统：按日程生成任务，店长在现场逐条拍照，AI
              逐条审核并直接给分，商家管理员在一处看清每家店做得怎么样。
            </p>
            <div className="fw-landing__actions">
              <Button size="lg" asChild>
                <Link to="/register">
                  注册商家
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/login">登录工作台</Link>
              </Button>
            </div>
            <dl className="fw-landing-hero__facts">
              <div>
                <dt>店长</dt>
                <dd>手机 App 拍照上传</dd>
              </div>
              <div>
                <dt>AI</dt>
                <dd>每条上传后几分钟内给出结论</dd>
              </div>
              <div>
                <dt>管理员</dt>
                <dd>Web 与 App 功能相同</dd>
              </div>
            </dl>
          </div>
          <div className="fw-landing-hero__stage" data-reveal>
            <StageBackdrop tone="on-primary" route="hero" />
            <ReviewSheetFragment />
          </div>
        </section>

        <section
          id="flow"
          className="fw-landing-flow"
          aria-labelledby="fw-landing-flow-title"
        >
          <div className="fw-landing-flow__copy">
            <h2 id="fw-landing-flow-title" data-reveal>
              店长打开 App，今天要做的都在这里
            </h2>
            <p data-reveal>
              系统每天按门店的日程方案生成任务。窗口开始前 1
              小时起可以上传，每个检查项写明要拍几张、要拍到什么。
            </p>
            <ul className="fw-landing-flow__list">
              <li data-reveal>
                <strong>只能现场拍。</strong>
                巡检照片调用相机，不能从相册选，服务端记下每张的上传时间。
              </li>
              <li data-reveal>
                <strong>多人同时巡检。</strong>
                本店任一店长都能上传任一条目，同一条以最后一次上传为准。
              </li>
              <li data-reveal>
                <strong>交齐自动提交。</strong>
                所有条目上传后自动变为已提交，截止时没交齐的记为逾期。
              </li>
            </ul>
          </div>
          <div className="fw-landing-flow__stage" data-reveal>
            <StageBackdrop tone="on-soft" route="flow" />
            <PhoneTodayFragment />
          </div>
        </section>

        <section
          id="review"
          className="fw-landing-review"
          aria-labelledby="fw-landing-review-title"
        >
          <StageBackdrop tone="on-primary" route="band" />
          <div className="fw-landing-review__head">
            <h2 id="fw-landing-review-title" data-reveal>
              每条上传，AI 单独审一次
            </h2>
            <p data-reveal>
              AI
              先看证据够不够：画面清不清楚、关键对象是否入镜。够了再对照验收要点判断，结论只有三种，打回和不合格必须写理由。
            </p>
          </div>
          <ul className="fw-landing-review__verdicts">
            {demoVerdicts.map((verdict) => (
              <li key={verdict.result} data-reveal>
                <VerdictFragment verdict={verdict} />
                <p className="fw-landing-review__note">
                  <strong>{verdict.label}：</strong>
                  {verdict.note}
                </p>
              </li>
            ))}
          </ul>
          <p className="fw-landing-review__fallback" data-reveal>
            AI 调用失败会自动重试，仍失败的条目转给管理员人工判；模板也可以关闭
            AI，全部由管理员审核。
          </p>
        </section>

        <section
          id="board"
          className="fw-landing-board-section"
          aria-labelledby="fw-landing-board-title"
        >
          <div className="fw-landing-board-section__stage" data-reveal>
            <StageBackdrop tone="on-soft" route="board" />
            <DashboardFragment />
          </div>
          <div className="fw-landing-board-section__copy">
            <h2 id="fw-landing-board-title" data-reveal>
              哪家店掉队，一眼看出来
            </h2>
            <p data-reveal>
              看板按周统计，可切换到月，按门店、店长和日期趋势看完成率、逾期数、自检准确率和平均分。
            </p>
            <p data-reveal>
              自检准确率比的是店长第一次上传时的自评和这一条的第一次结论，反复重传刷不高。
            </p>
          </div>
        </section>

        <section
          className="fw-landing-setup"
          aria-labelledby="fw-landing-setup-title"
        >
          <h2 id="fw-landing-setup-title" data-reveal>
            配一次，每天自动排
          </h2>
          <dl className="fw-landing-setup__facts">
            {scheduleFacts.map((fact) => (
              <div key={fact.title} data-reveal>
                <dt>{fact.title}</dt>
                <dd>{fact.body}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section
          id="rules"
          className="fw-landing-rules"
          aria-labelledby="fw-landing-rules-title"
        >
          <h2 id="fw-landing-rules-title" data-reveal>
            规则写在明处
          </h2>
          <div className="fw-landing-rules__text">
            {rules.map((rule) => (
              <p key={rule.q} data-reveal>
                <strong>{rule.q}</strong>
                {rule.a}
              </p>
            ))}
          </div>
        </section>

        <section
          className="fw-landing-cta"
          aria-labelledby="fw-landing-cta-title"
        >
          <StageBackdrop tone="on-ink" route="cta" />
          <div>
            <h2 id="fw-landing-cta-title" data-reveal>
              从注册商家开始
            </h2>
            <p data-reveal>
              填商家名称、时区和管理员邮箱，验证邮箱后直接进入控制台，再添加门店和店长。
            </p>
          </div>
          <div className="fw-landing__actions" data-reveal>
            <Button size="lg" variant="secondary" asChild>
              <Link to="/register">
                注册商家
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button size="lg" variant="ghost" asChild>
              <Link to="/login">已有账号，去登录</Link>
            </Button>
          </div>
        </section>
      </main>

      <footer className="fw-landing__footer">
        <span>{APP_NAME} · 门店巡检平台</span>
        <span>页面中的门店、人员和数字均为示例</span>
      </footer>
    </div>
  );
}
