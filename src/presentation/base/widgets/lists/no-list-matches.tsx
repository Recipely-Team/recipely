import { ErrorState } from '@presentation/base/widgets/feedback/error-state';
import { SeverityType } from '@presentation/base/theme/colors/surfaces/severity-type';
import { useTranslations } from '@presentation/i18n';

export interface NoListMatchesProps {
  term: string;
  onClear: () => void;
}

/** A search inside the viewer's own list that found nothing: what was asked, and the way back to the list. */
export const NoListMatches = ({ term, onClear }: NoListMatchesProps): React.JSX.Element => {
  const t = useTranslations();
  return (
    <ErrorState
      icon="search"
      severity={SeverityType.Neutral}
      title={t.myRecipes.searchEmptyTitle.replace('{q}', term)}
      body={t.myRecipes.searchEmptyBody}
      primaryLabel={t.myRecipes.clearSearch}
      onPrimary={onClear}
    />
  );
};
