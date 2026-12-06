import { Link } from 'react-router-dom';
import { FiCompass } from 'react-icons/fi';
import { EmptyState } from '../../components/common/Feedback';
import { Page } from '../../components/customer/PublicUI';
import { btn } from '../../utils/ui';

export default function NotFoundPage() {
  return (
    <Page>
      <EmptyState
        icon={FiCompass}
        title="Halaman tidak ada"
        text="Mungkin tautannya salah atau sudah dipindah."
        action={
          <Link to="/" className={btn('dark')}>
            Ke beranda
          </Link>
        }
      />
    </Page>
  );
}
