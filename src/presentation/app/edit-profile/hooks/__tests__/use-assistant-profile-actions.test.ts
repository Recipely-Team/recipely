import { act } from 'react-test-renderer';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { EditProfileSaveOutcome, type EditProfileSaveOutcomeType } from '@presentation/app/edit-profile/model/edit-profile-save-outcome';
import { useAssistantProfileActions } from '@presentation/app/edit-profile/hooks/use-assistant-profile-actions';

const mount = (over: { displayName?: string; bio?: string; isDirty?: boolean; outcome?: EditProfileSaveOutcomeType } = {}) => {
  const onChangeName = jest.fn();
  const onChangeBio = jest.fn();
  const onSave = jest.fn(async () => over.outcome ?? EditProfileSaveOutcome.Saved);
  const handle = renderAssistantHook(() =>
    useAssistantProfileActions({
      displayName: over.displayName ?? 'Ayşe',
      bio: over.bio ?? 'Yemek yapmayı severim',
      onChangeName,
      onChangeBio,
      onSave,
      isDirty: over.isDirty ?? false,
    }),
  );
  return { ...handle, onChangeName, onChangeBio, onSave };
};

describe('useAssistantProfileActions', () => {
  describe('what the assistant is told', () => {
    it('names the profile and says nothing is unsaved', () => {
      expect(mount().registry.screenContext).toContain('profile=Ayşe');
      expect(mount().registry.screenContext).toContain('unsaved=no');
    });

    it('calls a profile whose name was emptied unnamed, in the line and in the reading', () => {
      const { registry } = mount({ displayName: '', isDirty: true });

      expect(registry.screenContext).toContain('profile=unnamed');
      expect(registry.screenContext).toContain('unsaved=yes');
      expect(registry.screenReading).toContain('name=unnamed');
      expect(registry.screenReading).toContain('unsaved=yes');
    });

    it('keeps the bio off the per-turn line but reads it on request', () => {
      const { registry } = mount();

      expect(registry.screenContext).not.toContain('Yemek yapmayı');
      expect(registry.screenReading).toContain('bio=Yemek yapmayı severim');
    });
  });

  describe('updateProfile', () => {
    it('writes the name and asks the user to save', async () => {
      const { registry, onChangeName } = mount();

      const result = await act(async () => registry.run(AssistantAction.UpdateProfile, 'displayName=Şükrü Çelik'));

      expect(onChangeName).toHaveBeenCalledWith('Şükrü Çelik');
      expect(result).toMatchObject({ ok: true, awaiting: true });
    });

    it('writes the bio and asks the user to save', async () => {
      const { registry, onChangeBio } = mount();

      const result = await act(async () => registry.run(AssistantAction.UpdateProfile, 'bio=Tatlıcı'));

      expect(onChangeBio).toHaveBeenCalledWith('Tatlıcı');
      expect(result).toMatchObject({ ok: true, awaiting: true });
    });

    it('refuses a field the form does not have', async () => {
      const { registry, onChangeName, onChangeBio } = mount();

      const result = await act(async () => registry.run(AssistantAction.UpdateProfile, 'email=a@b.c'));

      expect(result).toMatchObject({ ok: false, error: 'unknown_field' });
      expect(onChangeName).not.toHaveBeenCalled();
      expect(onChangeBio).not.toHaveBeenCalled();
    });

    it('asks for field=value when the argument is not one', async () => {
      const { registry } = mount();

      const result = await act(async () => registry.run(AssistantAction.UpdateProfile, 'Ayşe'));

      expect(result).toMatchObject({ ok: false, error: 'expected_field_equals_value' });
    });
  });

  describe('saving', () => {
    it('saves when the user says save, and reports success', async () => {
      const { registry, onSave } = mount();

      const result = await act(async () => registry.run(AssistantAction.Save));

      expect(onSave).toHaveBeenCalled();
      expect(result).toMatchObject({ ok: true });
    });

    it('reports why the save did not happen', async () => {
      const outcome = Object.values(EditProfileSaveOutcome).find((o) => o !== EditProfileSaveOutcome.Saved) as EditProfileSaveOutcomeType;
      const { registry } = mount({ outcome });

      const result = await act(async () => registry.run(AssistantAction.Save));

      expect(result).toMatchObject({ ok: false, error: outcome });
    });

    it('answers a yes to the pending question with the same save', async () => {
      const { registry, onSave } = mount({ isDirty: true });

      await act(async () => registry.run(AssistantAction.Confirm));

      expect(onSave).toHaveBeenCalledTimes(1);
    });

    it('leaves the form as it is on a no', async () => {
      const { registry, onSave } = mount({ isDirty: true });

      const result = await act(async () => registry.run(AssistantAction.Cancel));

      expect(result).toMatchObject({ ok: true });
      expect(onSave).not.toHaveBeenCalled();
    });

    it('does not answer a yes or a no while nothing is pending', async () => {
      const { registry } = mount({ isDirty: false });

      expect(await registry.run(AssistantAction.Confirm)).toMatchObject({ ok: false, error: 'unavailable_here' });
      expect(await registry.run(AssistantAction.Cancel)).toMatchObject({ ok: false, error: 'unavailable_here' });
    });
  });
});
