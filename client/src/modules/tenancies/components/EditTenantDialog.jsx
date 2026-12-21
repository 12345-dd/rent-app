import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '../../../shared/ui/Button';
import { ErrorBox } from '../../../shared/ui/ErrorBox';
import { Modal } from '../../../shared/ui/Modal';
import { useUpdateTenant } from '../queries';
import { editTenantDefaults, editTenantSchema, toTenantUpdatePayload } from '../schemas';
import {
  EmergencyContactFields,
  HeadOfFamilyFields,
  IdProofFields,
  MembersField,
  SectionTitle,
} from './TenantFields';
import { useConfirm } from '../../../shared/ui/confirm/ConfirmContext';

/** Edit the family's details, e.g. fill in what was skipped for an existing tenant. */
export function EditTenantDialog({ open, onClose, tenant }) {
  return (
    <Modal open={open} onClose={onClose} title="Edit family details">
      {/* Rendered only while open, so the form starts from the saved values every time. */}
      <EditTenantForm tenant={tenant} onClose={onClose} />
    </Modal>
  );
}

function EditTenantForm({ tenant, onClose }) {
  const update = useUpdateTenant(tenant._id);
  const confirm = useConfirm();
  const [photo, setPhoto] = useState(null);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(editTenantSchema), defaultValues: editTenantDefaults(tenant) });

  const onSubmit = async (data) => {
    const sure = await confirm({
      title: 'Save the changes?',
      message: `The family details of ${data.name} will be saved.`,
      confirmLabel: 'Yes, save',
    });
    if (sure) update.mutate({ data: toTenantUpdatePayload(data), idPhoto: photo }, { onSuccess: onClose });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
      <ErrorBox error={update.error} />

      <div>
        <SectionTitle title="Head of the family" />
        <HeadOfFamilyFields register={register} errors={errors} />
      </div>
      <div>
        <SectionTitle title="Emergency contact" />
        <EmergencyContactFields register={register} errors={errors} />
      </div>
      <div>
        <SectionTitle title="Family members" />
        <MembersField control={control} register={register} errors={errors} />
      </div>
      <div>
        <SectionTitle title="ID proof" />
        <IdProofFields
          register={register}
          control={control}
          errors={errors}
          photo={photo}
          onPhotoChange={setPhoto}
          existingFile={tenant.idProof?.file}
        />
      </div>

      <div className="flex gap-3 border-t border-slate-100 pt-4">
        <Button variant="secondary" onClick={onClose} disabled={update.isPending}>
          Cancel
        </Button>
        <Button type="submit" className="flex-1" loading={update.isPending}>
          Save changes
        </Button>
      </div>
    </form>
  );
}
