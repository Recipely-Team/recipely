import { Redirect } from 'expo-router';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { PageTitle } from '@presentation/base/widgets/head/page-title';
import { RoutePaths } from '@presentation/base/constants';
import { DiaryCalendarView } from '@presentation/app/diary/calendar/body/diary-calendar-view';
import { useTranslations } from '@presentation/i18n';
import { useIsHydrated } from '@presentation/base/responsive/use-is-hydrated';

/**
 * The Diary's month page (design spec → Food Diary §5). A phone layout only:
 * an expanded viewport already shows the month in the Day view's rail, so a
 * link or a resize landing here there goes back to the Day view.
 */
export const DiaryCalendarScreen = (): React.JSX.Element => {
  const t = useTranslations();
  const { isExpanded } = useLayout();
  const isHydrated = useIsHydrated();
  if (isExpanded) return <Redirect href={RoutePaths.diary} />;
  return (
    <>
      <PageTitle subject={t.diary.calendarTitle} />
      {isHydrated ? <DiaryCalendarView /> : null}
    </>
  );
};

export default DiaryCalendarScreen;
