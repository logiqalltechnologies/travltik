import React, { useState, useEffect, lazy, Suspense } from "react";
import { useDashboardState } from "./hooks/useDashboardState";
import { DashboardHeader } from "./components/DashboardHeader";
import { SidebarNavigation } from "./components/SidebarNavigation";
import { ToastNotification } from "./components/ToastNotification";

const ChangeVaultPasswordModal = lazy(() => import("./components/VaultPasswordModal").then(m => ({ default: m.ChangeVaultPasswordModal })));
const ResetVaultPasswordModal = lazy(() => import("./components/VaultPasswordModal").then(m => ({ default: m.ResetVaultPasswordModal })));
const NewAppModal = lazy(() => import("./components/NewAppModal").then(m => ({ default: m.NewAppModal })));

const DashboardOverview = lazy(() => import("./sections/DashboardOverview").then(m => ({ default: m.DashboardOverview })));
const VisaReadinessScore = lazy(() => import("./sections/VisaReadinessScore").then(m => ({ default: m.VisaReadinessScore })));
const VisaApplications = lazy(() => import("./sections/VisaApplications").then(m => ({ default: m.VisaApplications })));
const PreDepartureLuggage = lazy(() => import("./sections/PreDepartureLuggage").then(m => ({ default: m.PreDepartureLuggage })));
const DocumentVault = lazy(() => import("./sections/DocumentVault").then(m => ({ default: m.DocumentVault })));
const ProfileSettings = lazy(() => import("./sections/ProfileSettings").then(m => ({ default: m.ProfileSettings })));
const Consultations = lazy(() => import("./sections/Consultations").then(m => ({ default: m.Consultations })));

const TravellerSectionFallback = () => (
    <div className="bg-white/95 rounded-[24px] border border-[#dccaf7]/70 p-12 text-center shadow-[0_16px_40px_-18px_rgba(67,15,122,0.12)] animate-pulse">
        <div className="w-10 h-10 rounded-full bg-[#eee3fc] mx-auto mb-3" />
        <p className="text-xs font-bold text-[#675f80]">Loading your travel workspace...</p>
    </div>
);

export function UserDashboard() {
    const state = useDashboardState();
    const [isServiceProvider, setIsServiceProvider] = useState<boolean>(false);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            try {
                const expertLoggedIn = localStorage.getItem('expert_isLoggedIn') === 'true';
                const expertEmail = localStorage.getItem('expert_email');
                const userRole = localStorage.getItem('user_role') || sessionStorage.getItem('user_role');
                const travltikUser = (localStorage.getItem('abroadzen_user') || localStorage.getItem('travltik_user'));
                let isExpertType = false;
                if (travltikUser) {
                    const u = JSON.parse(travltikUser);
                    if (u && (u.type === 'expert' || u.role === 'expert')) isExpertType = true;
                }
                setIsServiceProvider(expertLoggedIn || Boolean(expertEmail) || userRole === 'expert' || isExpertType);
            } catch(e) {}
        }
    }, []);

    return (
        <div 
            className="min-h-screen bg-[radial-gradient(ellipse_at_top_left,_#f7f2fe_0%,_#ffffff_42%,_#f1fbf6_100%)] text-[#1b1233] font-sans antialiased selection:bg-[#581db5] selection:text-white [-webkit-font-smoothing:antialiased] [-moz-osx-font-smoothing:grayscale] [text-rendering:optimizeLegibility]"
            style={{
                WebkitFontSmoothing: 'antialiased',
                MozOsxFontSmoothing: 'grayscale',
                textRendering: 'optimizeLegibility'
            }}
        >
            {/* Top Navigation Bar */}
            <DashboardHeader
                dashboardSearch={state.dashboardSearch}
                setDashboardSearch={state.setDashboardSearch}
                fullName={state.fullName}
                userDisplayName={state.userDisplayName}
                profilePhoto={state.profilePhoto}
                setIsMobileSidebarOpen={state.setIsMobileSidebarOpen}
                setActiveTab={state.setActiveTab}
                handleLogout={state.handleLogout}
                email={state.email}
                allNavItems={state.allNavItems}
                visasProcessingState={state.applications.visasProcessingState}
                setSelectedApplicationId={state.applications.setSelectedApplicationId}
            />

            <div className="flex flex-col lg:flex-row w-full min-h-[calc(100vh-68px)]">
                {/* Left Collapsible Sidebar */}
                <SidebarNavigation
                    activeTab={state.activeTab}
                    setActiveTab={state.setActiveTab}
                    isSidebarCollapsed={state.isSidebarCollapsed}
                    setIsSidebarCollapsed={state.setIsSidebarCollapsed}
                    isMobileSidebarOpen={state.isMobileSidebarOpen}
                    setIsMobileSidebarOpen={state.setIsMobileSidebarOpen}
                    navSections={state.navSections}
                    allNavItems={state.allNavItems}
                    applicationsCount={state.applications.visasProcessingState.length}
                    visasProcessingState={state.applications.visasProcessingState}
                    selectedApplicationId={state.applications.selectedApplicationId}
                    setSelectedApplicationId={state.applications.setSelectedApplicationId}
                    luggagePercent={state.luggage.luggageProgress.percent}
                    readinessScore={state.readiness.comprehensiveAuditMetrics.score}
                    handleLogout={state.handleLogout}
                />

                {/* Main Content Area */}
                <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-6">
                    {/* Service Provider Warning Alert */}
                    {isServiceProvider && (
                        <div className="p-4 sm:p-5 rounded-[24px] bg-gradient-to-r from-[#f7f2fe] via-amber-50/70 to-orange-50/70 border border-[#dccaf7] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[#1b1233] shadow-[0_14px_34px_-18px_rgba(67,15,122,0.12)] animate-fadeIn">
                            <div className="flex items-center gap-3">
                                <span className="text-2xl p-2 rounded-2xl bg-amber-100/80 shrink-0">⚠️</span>
                                <div className="text-xs sm:text-sm">
                                    <strong className="font-extrabold text-[#430f7a] block sm:inline">Service Provider Account Detected: </strong>
                                    <span className="text-[#4b4268]">You are currently signed in with a Service Provider (Expert) account. Switch to a Traveller account for your personal visas &amp; Document Vault.</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                                <a
                                    href="/login?role=seeker&redirect=/traveller/dashboard"
                                    className="flex-1 sm:flex-initial text-center px-5 py-2.5 rounded-full bg-gradient-to-r from-[#430f7a] to-[#581db5] hover:brightness-110 text-white font-bold text-xs shadow-xs transition active:scale-95"
                                >
                                    Login as Traveller
                                </a>
                                <a
                                    href="/service-provider/dashboard"
                                    className="flex-1 sm:flex-initial text-center px-4 py-2.5 rounded-full bg-white border border-[#dccaf7] text-[#430f7a] font-bold text-xs hover:bg-[#f7f2fe] transition active:scale-95"
                                >
                                    Provider Portal
                                </a>
                            </div>
                        </div>
                    )}

                    <Suspense fallback={<TravellerSectionFallback />}>
                    {/* 1. OVERVIEW DASHBOARD */}
                    {state.activeTab === "dashboard" && (
                        <DashboardOverview
                            userDisplayName={state.userDisplayName}
                            comprehensiveAuditMetrics={state.readiness.comprehensiveAuditMetrics}
                            visasProcessingState={state.applications.visasProcessingState}
                            luggageProgress={state.luggage.luggageProgress}
                            documents={state.documents.documents}
                            hasIeltsScore={state.readiness.hasIeltsScore}
                            overallBand={state.readiness.overallBand}
                            ieltsScore={state.readiness.ieltsScore}
                            handleUpdateIelts={state.readiness.handleUpdateIelts}
                            hasVaultPassword={state.vaultPassword.hasVaultPassword}
                            isVaultUnlocked={state.vaultPassword.isVaultUnlocked}
                            setActiveTab={state.setActiveTab}
                            setSelectedApplicationId={state.applications.setSelectedApplicationId}
                        />
                    )}

                    {/* 2. VISA READINESS SCORE */}
                    {state.activeTab === "visa-readiness" && (
                        <VisaReadinessScore
                            selectedDestination={state.selectedDestination}
                            selectedPassport={state.selectedPassport}
                            readiness={state.readiness}
                            vaultChecklistState={state.documents.vaultChecklistState}
                            toggleReadinessDoc={state.readiness.toggleReadinessDoc}
                            setActiveTab={state.setActiveTab}
                            handleVaultDocScan={state.documents.handleVaultDocScan}
                            visasProcessingState={state.applications.visasProcessingState}
                            selectedApplicationId={state.applications.selectedApplicationId}
                            setSelectedApplicationId={state.applications.setSelectedApplicationId}
                        />
                    )}

                    {/* 3. ACTIVE VISA CASES */}
                    {state.activeTab === "cases" && (
                        <VisaApplications
                            visasProcessingState={state.applications.visasProcessingState}
                            selectedApplicationId={state.applications.selectedApplicationId}
                            setSelectedApplicationId={state.applications.setSelectedApplicationId}
                            editingAppId={state.applications.editingAppId}
                            setEditingAppId={state.applications.setEditingAppId}
                            editingAppName={state.applications.editingAppName}
                            setEditingAppName={state.applications.setEditingAppName}
                            handleRenameApplication={state.applications.handleRenameApplication}
                            handleDeleteApplication={state.applications.handleDeleteApplication}
                            handleCopyTrackingId={state.applications.handleCopyTrackingId}
                            copiedTrackingId={state.applications.copiedTrackingId}
                            setShowNewAppModal={state.applications.setShowNewAppModal}
                            showToastMsg={state.showToastMsg}
                            fullName={state.fullName}
                            userDisplayName={state.userDisplayName}
                            setActiveTab={state.setActiveTab}
                            readinessScore={state.readiness.comprehensiveAuditMetrics.score}
                            documents={state.documents.documents}
                        />
                    )}

                    {/* 4. PRE-DEPARTURE & LUGGAGE CHECKLIST */}
                    {(state.activeTab === "predeparture" || state.activeTab === "pre-departure") && (
                        <PreDepartureLuggage
                            selectedDestination={state.selectedDestination}
                            selectedPurpose={state.selectedPurpose}
                            fullName={state.fullName}
                            email={state.email}
                            isFetchingPreDepartureAi={state.luggage.isFetchingPreDepartureAi}
                            fetchPreDepartureAi={state.luggage.fetchPreDepartureAi}
                            luggageProgress={state.luggage.luggageProgress}
                            luggageActiveSection={state.luggage.luggageActiveSection}
                            setLuggageActiveSection={state.luggage.setLuggageActiveSection}
                            defaultLuggageItems={state.luggage.defaultLuggageItems}
                            customLuggageItems={state.luggage.customLuggageItems}
                            luggageChecklist={state.luggage.luggageChecklist}
                            toggleLuggageItem={state.luggage.toggleLuggageItem}
                            newLuggageCategory={state.luggage.newLuggageCategory}
                            setNewLuggageCategory={state.luggage.setNewLuggageCategory}
                            newLuggageItemText={state.luggage.newLuggageItemText}
                            setNewLuggageItemText={state.luggage.setNewLuggageItemText}
                            handleAddCustomLuggageItem={state.luggage.handleAddCustomLuggageItem}
                        />
                    )}

                    {/* 5. TRAVELLER DOCUMENTS VAULT */}
                    {state.activeTab === "scanned-documents" && (
                        <DocumentVault
                            hasVaultPassword={state.vaultPassword.hasVaultPassword}
                            isVaultUnlocked={state.vaultPassword.isVaultUnlocked}
                            vaultPasswordInput={state.vaultPassword.vaultPasswordInput}
                            setVaultPasswordInput={state.vaultPassword.setVaultPasswordInput}
                            vaultPasswordConfirm={state.vaultPassword.vaultPasswordConfirm}
                            setVaultPasswordConfirm={state.vaultPassword.setVaultPasswordConfirm}
                            showVaultPassword={state.vaultPassword.showVaultPassword}
                            setShowVaultPassword={state.vaultPassword.setShowVaultPassword}
                            vaultError={state.vaultPassword.vaultError}
                            setVaultError={state.vaultPassword.setVaultError}
                            isVaultSubmitting={state.vaultPassword.isVaultSubmitting}
                            handleSetInitialVaultPassword={state.vaultPassword.handleSetInitialVaultPassword}
                            handleUnlockVault={state.vaultPassword.handleUnlockVault}
                            handleLockVault={state.vaultPassword.handleLockVault}
                            setShowResetVaultPasswordModal={state.vaultPassword.setShowResetVaultPasswordModal}
                            setShowChangeVaultPasswordModal={state.vaultPassword.setShowChangeVaultPasswordModal}

                            documents={state.documents.documents}
                            setDocuments={state.documents.setDocuments}
                            selectedDestination={state.selectedDestination}
                            selectedPassport={state.selectedPassport}
                            selectedPurpose={state.selectedPurpose}
                            fullName={state.fullName}
                            email={state.email}

                            isScanningVaultDoc={state.documents.isScanningVaultDoc}
                            vaultDocSearch={state.documents.vaultDocSearch}
                            setVaultDocSearch={state.documents.setVaultDocSearch}
                            vaultDocTypeFilter={state.documents.vaultDocTypeFilter}
                            setVaultDocTypeFilter={state.documents.setVaultDocTypeFilter}
                            vaultDocSort={state.documents.vaultDocSort}
                            setVaultDocSort={state.documents.setVaultDocSort}
                            selectedVaultDoc={state.documents.selectedVaultDoc}
                            setSelectedVaultDoc={state.documents.setSelectedVaultDoc}
                            isEditingOcr={state.documents.isEditingOcr}
                            setIsEditingOcr={state.documents.setIsEditingOcr}
                            editOcrForm={state.documents.editOcrForm}
                            setEditOcrForm={state.documents.setEditOcrForm}
                            vaultDocMenuId={state.documents.vaultDocMenuId}
                            setVaultDocMenuId={state.documents.setVaultDocMenuId}
                            replacingDocId={state.documents.replacingDocId}
                            setReplacingDocId={state.documents.setReplacingDocId}
                            vaultActionToast={state.documents.vaultActionToast}
                            setVaultActionToast={state.documents.setVaultActionToast}
                            vaultAlert={state.documents.vaultAlert}
                            setVaultAlert={state.documents.setVaultAlert}

                            vaultFileInputRef={state.documents.vaultFileInputRef}
                            replaceFileInputRef={state.documents.replaceFileInputRef}
                            vaultUploadTargetReq={state.documents.vaultUploadTargetReq}
                            setVaultUploadTargetReq={state.documents.setVaultUploadTargetReq}
                            vaultUploadTargetReqRef={state.documents.vaultUploadTargetReqRef}
                            stagedPassportFile={state.documents.stagedPassportFile}
                            setStagedPassportFile={state.documents.setStagedPassportFile}
                            stagedPassportPreview={state.documents.stagedPassportPreview}
                            setStagedPassportPreview={state.documents.setStagedPassportPreview}

                            handleUploadVaultDocument={state.documents.handleUploadVaultDocument}
                            handleDownloadDoc={state.documents.handleDownloadDoc}
                            handleDeleteDoc={state.documents.handleDeleteDoc}
                            handleStartEditOcr={state.documents.handleStartEditOcr}
                            handleSaveEditOcr={state.documents.handleSaveEditOcr}
                            handleTriggerUploadForReq={state.documents.handleTriggerUploadForReq}
                            handleSubmitStagedPassport={state.documents.handleSubmitStagedPassport}
                        />
                    )}

                    {/* 6. PROFILE & SETTINGS */}
                    {state.activeTab === "profile" && (
                        <ProfileSettings
                            modalFirstName={state.modalFirstName}
                            setModalFirstName={state.setModalFirstName}
                            modalLastName={state.modalLastName}
                            setModalLastName={state.setModalLastName}
                            modalPhone={state.modalPhone}
                            setModalPhone={state.setModalPhone}
                            modalPhoto={state.modalPhoto}
                            setModalPhoto={state.setModalPhoto}
                            modalPassportCountry={state.modalPassportCountry}
                            setModalPassportCountry={state.setModalPassportCountry}
                            modalResidentOf={state.modalResidentOf}
                            setModalResidentOf={state.setModalResidentOf}
                            modalDestinations={state.modalDestinations}
                            setModalDestinations={state.setModalDestinations}
                            handleSaveProfileModal={state.handleSaveProfileModal}
                            userDisplayName={state.userDisplayName}
                            email={state.email}
                            showProfileModal={state.showProfileModal}
                            setShowProfileModal={state.setShowProfileModal}
                        />
                    )}

                    {/* 7. CONSULTATIONS, ESCROW VAULT & OTHER TABS */}
                    {state.activeTab !== "dashboard" &&
                        state.activeTab !== "profile" &&
                        state.activeTab !== "cases" &&
                        state.activeTab !== "scanned-documents" &&
                        state.activeTab !== "predeparture" &&
                        state.activeTab !== "pre-departure" &&
                        state.activeTab !== "visa-readiness" && (
                            <Consultations activeTab={state.activeTab} setActiveTab={state.setActiveTab} />
                    )}
                    </Suspense>
                </main>
            </div>

            {/* Modals (Lazy Mounted Only When Open) */}
            {state.applications.showNewAppModal && (
                <Suspense fallback={null}>
                    <NewAppModal
                        show={state.applications.showNewAppModal}
                        onClose={() => state.applications.setShowNewAppModal(false)}
                        onSubmit={state.applications.handleCreateNewApplication}
                        newAppName={state.applications.newAppName}
                        setNewAppName={state.applications.setNewAppName}
                        newAppDest={state.applications.newAppDest}
                        setNewAppDest={state.applications.setNewAppDest}
                        newAppPass={state.applications.newAppPass}
                        setNewAppPass={state.applications.setNewAppPass}
                        newAppPurpose={state.applications.newAppPurpose}
                        setNewAppPurpose={state.applications.setNewAppPurpose}
                        selectedDestination={state.selectedDestination}
                        selectedPassport={state.selectedPassport}
                        selectedPurpose={state.selectedPurpose}
                        visasProcessingCount={state.applications.visasProcessingState.length}
                    />
                </Suspense>
            )}

            {state.vaultPassword.showChangeVaultPasswordModal && (
                <Suspense fallback={null}>
                    <ChangeVaultPasswordModal
                        show={state.vaultPassword.showChangeVaultPasswordModal}
                        onClose={() => state.vaultPassword.setShowChangeVaultPasswordModal(false)}
                        onSubmit={state.vaultPassword.handleChangeVaultPassword}
                        vaultOldPasswordInput={state.vaultPassword.vaultOldPasswordInput}
                        setVaultOldPasswordInput={state.vaultPassword.setVaultOldPasswordInput}
                        showVaultOldPassword={state.vaultPassword.showVaultOldPassword}
                        setShowVaultOldPassword={state.vaultPassword.setShowVaultOldPassword}
                        vaultPasswordInput={state.vaultPassword.vaultPasswordInput}
                        setVaultPasswordInput={state.vaultPassword.setVaultPasswordInput}
                        showVaultPassword={state.vaultPassword.showVaultPassword}
                        setShowVaultPassword={state.vaultPassword.setShowVaultPassword}
                        vaultPasswordConfirm={state.vaultPassword.vaultPasswordConfirm}
                        setVaultPasswordConfirm={state.vaultPassword.setVaultPasswordConfirm}
                        vaultError={state.vaultPassword.vaultError}
                        isVaultSubmitting={state.vaultPassword.isVaultSubmitting}
                    />
                </Suspense>
            )}

            {state.vaultPassword.showResetVaultPasswordModal && (
                <Suspense fallback={null}>
                    <ResetVaultPasswordModal
                        show={state.vaultPassword.showResetVaultPasswordModal}
                        onClose={() => state.vaultPassword.setShowResetVaultPasswordModal(false)}
                        onSubmit={state.vaultPassword.handleResetVaultPassword}
                        vaultAccountPasswordInput={state.vaultPassword.vaultAccountPasswordInput}
                        setVaultAccountPasswordInput={state.vaultPassword.setVaultAccountPasswordInput}
                        vaultPasswordInput={state.vaultPassword.vaultPasswordInput}
                        setVaultPasswordInput={state.vaultPassword.setVaultPasswordInput}
                        showVaultPassword={state.vaultPassword.showVaultPassword}
                        setShowVaultPassword={state.vaultPassword.setShowVaultPassword}
                        vaultPasswordConfirm={state.vaultPassword.vaultPasswordConfirm}
                        setVaultPasswordConfirm={state.vaultPassword.setVaultPasswordConfirm}
                        vaultError={state.vaultPassword.vaultError}
                        isVaultSubmitting={state.vaultPassword.isVaultSubmitting}
                    />
                </Suspense>
            )}

            <ToastNotification
                message={state.dashboardToast || (state.profileUpdatedToast ? "Travel profile updated successfully!" : null)}
            />
        </div>
    );
};

export default UserDashboard;
