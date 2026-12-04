import { useState } from "react";
import { FaTicketAlt, FaLifeRing } from "react-icons/fa";
import SupportDepartmentLanding from "../../../../components/SupportDepartmentLanding";
import CreateSupportTicketModal from "../../../../components/CreateSupportTicketModal";
import RequesterTicketHistory from "../../../../components/RequesterTicketHistory";
import { SORA, CARD } from "../components/studentTheme";

export default function StudentSupportTeam() {
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleModalClose = () => {
    setIsTicketModalOpen(false);
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div style={{ fontFamily: SORA }} className="max-w-5xl mx-auto space-y-5 pb-10 text-left">
      <section className={`${CARD} p-5 flex flex-col sm:flex-row sm:items-center gap-4`}>
        <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 text-white text-xl flex items-center justify-center shadow-lg shadow-purple-600/25 shrink-0">
          <FaLifeRing />
        </span>
        <div className="flex-1 min-w-0">
          <h1 className="text-lg sm:text-xl font-black tracking-tight text-slate-900 dark:text-white">App support team</h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Problem with the app or your account? Raise a ticket and our team will reply here.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSelectedDepartment(null);
            setIsTicketModalOpen(true);
          }}
          className="h-11 px-5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-sm font-bold shadow-lg shadow-purple-600/25 flex items-center justify-center gap-2 shrink-0 cursor-pointer transition active:scale-[0.98]"
        >
          <FaTicketAlt /> New ticket
        </button>
      </section>

      {/* Department Selection Landing */}
      <SupportDepartmentLanding
        hideBilling={true}
        onSelectDepartment={(dept) => {
          setSelectedDepartment(dept);
          setIsTicketModalOpen(true);
        }}
      />

      {/* Requester Ticket History */}
      <RequesterTicketHistory refreshTrigger={refreshTrigger} />

      <CreateSupportTicketModal
        isOpen={isTicketModalOpen}
        hideBilling={true}
        initialDepartment={selectedDepartment}
        onClose={handleModalClose}
      />
    </div>
  );
}
