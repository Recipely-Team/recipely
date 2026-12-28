import { act } from 'react-test-renderer';
import { GUEST_DIET_KEY } from '@application/diet/diet-profile-of';
import { dietStore } from '@application/diet/diet-store';
import { Diet } from '@domain/diet/diet';
import { DietProfile } from '@domain/diet/diet-profile';
import { useRequestDiet } from '@presentation/app/create-recipe/hooks/session/use-request-diet';
import { DietLine } from '@presentation/app/create-recipe/items/prompt/diet-line';
import { pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { t } from '@presentation/i18n';

const choose = (profile: DietProfile): void => dietStore.setState({ byPerson: { [GUEST_DIET_KEY]: profile } });
const veganNoSoy = DietProfile.empty.withDiet(Diet.Vegan).withAvoided('soy', true);

describe('the diet on an AI request', () => {
  beforeAll(() => dietStore.getState().hydrate());
  afterEach(() => dietStore.setState({ byPerson: {} }));

  it('shows nothing when no diet is set', () => {
    expect(textContent(renderComponent(<DietLine isLeftOut={false} onToggle={jest.fn()} />).root)).toEqual([]);
  });

  it('says the diet goes along and offers to leave it out', () => {
    choose(veganNoSoy);
    const onToggle = jest.fn();
    const { root } = renderComponent(<DietLine isLeftOut={false} onToggle={onToggle} />);

    expect(textContent(root)).toEqual([t().diet.withRequest, `${t().diet.diets.vegan} · ${t().diet.avoid}: ${t().diet.kinds.soy}`, t().diet.leaveOut]);
    pressByText(root, t().diet.leaveOut);
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(resolvePressStyles(root, { pressed: true }))).not.toBe(JSON.stringify(resolvePressStyles(root, {})));
  });

  it('offers it back once left out, and names only what was chosen', () => {
    choose(DietProfile.empty.withAvoided('soy', true));
    expect(textContent(renderComponent(<DietLine isLeftOut onToggle={jest.fn()} />).root)).toEqual([t().diet.title, `${t().diet.avoid}: ${t().diet.kinds.soy}`, t().diet.useMine]);
    choose(DietProfile.empty.withDiet(Diet.Vegan));
    expect(textContent(renderComponent(<DietLine isLeftOut onToggle={jest.fn()} />).root)).toContain(t().diet.diets.vegan);
  });

  it('sends the diet with the request unless it was left out', async () => {
    const hook = renderHookIn(useRequestDiet);
    expect(await hook.current.read()).toBeUndefined();
    choose(veganNoSoy);
    expect(await hook.current.read()).toBe(veganNoSoy);
    act(() => hook.current.toggle());
    expect(await hook.current.read()).toBeUndefined();
  });
});
