import { emptyPrivateFields, emptyPropertyFields } from '@/lib/property-form-data';
import PropertyEditor from '@/components/admin/PropertyEditor';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Add Property — Admin' };

export default function NewPropertyPage() {
  return (
    <PropertyEditor
      mode="create"
      initialFields={emptyPropertyFields({ published: false })}
      initialPrivate={emptyPrivateFields()}
      initialImages={[]}
    />
  );
}
