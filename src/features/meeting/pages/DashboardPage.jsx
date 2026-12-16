import Button from '@/shared/components/Button';
import CalendarDay from '@/shared/components/CalendarDay';
import { EventDot } from '@/shared/components/CalendarEvent';
import Card from '@/shared/components/Card';
import FilterChip from '@/shared/components/FilterChip';
import IconButton from '@/shared/components/IconButton';
import MeetingStatusBadge from '@/shared/components/MeetingStatusBadge';
import MinutesStatusBadge from '@/shared/components/MinutesStatusBadge';
import PageHeader from '@/shared/components/PageHeader';
import SearchField from '@/shared/components/SearchField';
import { WEEKDAY_LABELS, buildMonthWeeks, formatMonthTitle } from '@/features/schedule/utils/calendar.js';
import broadcastIcon from '@/shared/assets/broadcast.svg';
import clockCountdownIcon from '@/shared/assets/clock-countdown.svg';
import filePdfIcon from '@/shared/assets/file-pdf.svg';
import notePencilIcon from '@/shared/assets/note-pencil.svg';
import { DASHBOARD_AGENDA, DASHBOARD_CARDS, DASHBOARD_DATE, DASHBOARD_FILTERS, EVENT_DATES } from '../dashboardMockData.js';
import styles from './DashboardPage.module.css';

const FOOTER_ICONS = {
  broadcast: broadcastIcon,
  'clock-countdown': clockCountdownIcon,
  'file-pdf': filePdfIcon,
  'note-pencil': notePencilIcon,
};

// 필터 건수는 카드 목업에서 계산한다 (전체·진행 중·예정됨·종료된 회의)
function getFilterCount(key) {
  if (key === 'all') return DASHBOARD_CARDS.length;
  if (key === 'ended') return DASHBOARD_CARDS.filter((card) => card.status === 'published' || card.status === 'edited').length;
  return DASHBOARD_CARDS.filter((card) => card.status === key).length;
}

function MiniCalendar() {
  const weeks = buildMonthWeeks({ year: DASHBOARD_DATE.year, month: DASHBOARD_DATE.month });
  const todayKey = DASHBOARD_DATE.key;

  return (
    <div className={styles.calendarWrap} data-dashboard-calendar>
      <Card padding="md" noShadow>
        <div className={styles.calendarCard}>
          <div className={styles.calendarToolbar}>
            <Button variant="secondary" size="md" staticPreview>
              오늘
            </Button>
            <div className={styles.calendarNav}>
              <IconButton icon="chevron_left" label="이전 달" size="md" variant="ghost" staticPreview />
              <IconButton icon="chevron_right" label="다음 달" size="md" variant="ghost" staticPreview />
            </div>
            <h2 className={styles.calendarMonth}>{formatMonthTitle({ year: DASHBOARD_DATE.year, month: DASHBOARD_DATE.month })}</h2>
            <div className={styles.calendarSpacer} aria-hidden="true" />
          </div>

          <div className={styles.weekdayHeader}>
            {WEEKDAY_LABELS.map((label, index) => (
              <div key={label} className={[styles.weekdayCell, index === 0 && styles.weekdaySunday].filter(Boolean).join(' ')}>
                {label}
              </div>
            ))}
          </div>

          <div className={styles.calendarWeeks}>
            {weeks.map((week, weekIndex) => (
              <div key={weekIndex} className={styles.weekRow}>
                {week.map((day) => (
                  <CalendarDay
                    key={day.key}
                    day={day.date.getDate()}
                    variant="mini"
                    dashboard
                    today={day.key === todayKey}
                    sunday={day.isSunday}
                    outside={!day.isCurrentMonth}
                    eventDot={EVENT_DATES.has(day.key)}
                  />
                ))}
              </div>
            ))}
          </div>

          <div className={styles.agendaSection} data-dashboard-agenda>
            <h3 className={styles.agendaTitle}>12월 7일 (월) 목록</h3>
            <div className={styles.agendaList}>
              {DASHBOARD_AGENDA.map((item) => (
                <div key={item.id} className={styles.agendaItem}>
                  <EventDot color={item.dotColor} />
                  <div className={styles.agendaContent}>
                    <span className={[styles.agendaItemTitle, item.titleBold && styles.agendaItemTitleBold].join(' ')}>{item.title}</span>
                    <span className={styles.agendaItemTime}>{item.time}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

function CardFooter({ card }) {
  return (
    <div className={styles.cardFooter}>
      <div className={styles.footerText}>
        <img src={FOOTER_ICONS[card.footerIcon]} alt="" className={styles.footerIcon} />
        <span>{card.footerText}</span>
      </div>
      <div className={styles.cardButtonBox}>
        <Button variant={card.buttonVariant} size="md" fullWidth staticPreview>
          {card.buttonLabel}
        </Button>
      </div>
    </div>
  );
}

function MeetingCard({ card }) {
  return (
    <div className={styles.cardWrap} data-dashboard-card={card.id}>
      <Card padding="md" strongBorder={card.strongBorder} noShadow>
        <div className={styles.cardInner}>
          <div className={styles.cardBody}>
            <div className={styles.cardHeader}>
              <MeetingStatusBadge status={card.status} appearance="home" />
              <span className={styles.cardTime}>{card.time}</span>
            </div>
            <h3 className={styles.cardTitle}>{card.title}</h3>
            <div className={styles.cardMeta}>
              <div className={styles.metaRow}>
                <span className={styles.metaLabel}>장소</span>
                <span className={styles.metaValue}>{card.location}</span>
              </div>
              <div className={styles.metaRow}>
                <span className={styles.metaLabel}>참여자</span>
                <span className={styles.metaValue}>{card.attendees}</span>
              </div>
            </div>
          </div>
          <CardFooter card={card} />
        </div>
      </Card>
    </div>
  );
}

function MinutesCard({ card }) {
  return (
    <div className={styles.cardWrap} data-dashboard-card={card.id}>
      <Card padding="md" noShadow>
        <div className={styles.cardInner}>
          <div className={styles.cardBody}>
            <div className={styles.cardHeader}>
              <MinutesStatusBadge status={card.status} showPdf={card.showPdf} />
              <span className={styles.cardTime}>{card.date}</span>
            </div>
            <h3 className={styles.cardTitle}>{card.title}</h3>
            <p className={styles.cardSummary}>{card.summary}</p>
          </div>
          <CardFooter card={card} />
        </div>
      </Card>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className={styles.page} data-dashboard-page>
      <PageHeader
        inline
        title="회의 일정 및 목록"
        description={`2026.12.07 (월) · 오늘 예정된 회의 ${DASHBOARD_AGENDA.length}건`}
      />

      <div className={styles.content}>
        <div className={styles.leftColumn}>
          <MiniCalendar />
        </div>

        <div className={styles.rightColumn}>
          <div className={styles.toolbar}>
            <div className={styles.filters}>
              {DASHBOARD_FILTERS.map((filter) => (
                <FilterChip key={filter.key} variant="tab" selected={filter.selected} staticPreview>
                  {`${filter.label} (${getFilterCount(filter.key)})`}
                </FilterChip>
              ))}
            </div>
            <div className={styles.searchWrapper}>
              <SearchField staticPreview showClear value="회의명, 참여자, 장소 검색" size="md" />
            </div>
          </div>

          <div className={styles.cardsGrid}>
            {DASHBOARD_CARDS.map((card) =>
              card.type === 'meeting' ? <MeetingCard key={card.id} card={card} /> : <MinutesCard key={card.id} card={card} />,
            )}
          </div>

          <div className={styles.allMeetingsRow}>
            <Button variant="secondary" size="md" trailingIcon="chevron_right" staticPreview>
              회의 전체 보기
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
