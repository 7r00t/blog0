import { AdminPage } from "@/components/admin/admin-page";
import { MpesaHistory } from "../components/mpesa-history";

export default function TransactionsPage() {
    return (
        <AdminPage title="Transactions" description="M-Pesa donations made through the support box." width="wide">
            <MpesaHistory />
        </AdminPage>
    );
}
