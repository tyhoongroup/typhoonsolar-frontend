'use client';

import React from 'react';
import { X, Printer, FileText } from 'lucide-react';

interface ModelAgreementModalProps {
  isOpen: boolean;
  onClose: () => void;
  inquiry: any;
  projectId: string;
}

export function ModelAgreementModal({
  isOpen,
  onClose,
  inquiry,
  projectId,
}: ModelAgreementModalProps) {
  if (!isOpen || !inquiry) return null;

  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = String(now.getFullYear());
  const dateFormatted = `${dd}-${mm}-${yyyy}`;
  const dateDots = `${dd}.${mm}.${yyyy}`;

  const q = inquiry.quotation || {};
  const kw = Number(q.plantCapacityKw || inquiry.requestedKw || 6);
  const dealAmount = Number(inquiry.dealAmount || q.grossCost || 0);
  const customerName = (inquiry.customerName || 'CONSUMER NAME').toUpperCase();
  const customerAddress = inquiry.address || 'Consumer Address';
  const customerCity = inquiry.city || 'Vadodara';

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Bar */}
        <div className="no-print flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-typhoon-navy shrink-0" />
            <h3 className="text-sm font-bold text-typhoon-navy truncate">
              Annexure 2 · Model Draft Agreement · {projectId}
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-1.5 rounded-xl bg-typhoon-navy hover:bg-typhoon-navy-light text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-typhoon-navy cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Model Agreement Body (Matches model aggrement.docx) */}
        <div className="p-5 sm:p-8 overflow-y-auto space-y-3 text-xs sm:text-[13px] text-slate-900 leading-relaxed bg-white">
          <div className="text-center space-y-1 pb-2 border-b border-slate-300">
            <p className="font-bold text-sm uppercase">Annexure 2</p>
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Model Draft Agreement between Consumer &amp; Vendor for installation of grid connected rooftop solar (RTS) project under PM – Surya Ghar: Muft Bijli Yojana
            </h2>
          </div>

          <p>
            This agreement is executed on <strong>-{dd}-(Day)-{mm}-(Month)-{yyyy}-(Year)</strong> for design, supply, installation, commissioning and 5-year comprehensive maintenance of RTS project/system along with warranty under PM Surya Ghar: Muft Bijli Yojana
          </p>

          <p className="font-bold text-center">Between</p>

          <p>
            <strong>{customerName}</strong> having <strong>{customerAddress}</strong>, District: <strong>{customerCity}</strong>, State: <strong>GUJARAT</strong> (hereinafter referred to as First Party i.e. consumer / purchaser / owner of system).
          </p>

          <p className="font-bold text-center">And</p>

          <p>
            <strong>TYPHOON SOLAR SYSTEM</strong> (Name of Vendor) having registered office at <strong>TF-330 ANANTA SIGNATURE, Motnath Mahadev Mandir Rd, near DENA CROSSING, Harni, Vadodara</strong>, (hereinafter referred to as Second Party i.e. Vendor / contractor / System Integrator).
          </p>

          <p className="font-bold">Whereas</p>
          <p>
            First Party wishes to install a Grid Connected Rooftop Solar Plant on the rooftop of the residential building of the Consumer under PM Surya Ghar: Muft Bijli Yojana.
          </p>

          <p className="font-bold">And whereas</p>
          <p>
            Second Party has verified availability of appropriate roof and found it feasible to install a Grid Connected Roof Top Solar plant ({kw} kW) and that the second party is willing to design, supply, install, test, commission and carry out Operation &amp; Maintenance of the Rooftop Solar plant for 5 year period.
          </p>

          <p className="font-semibold">
            On this day, the First Party and Second Party agree to the following:
          </p>

          <div className="space-y-1.5">
            <p className="font-bold underline">The First Party hereby undertakes to perform the following activities:</p>
            <ol className="list-decimal pl-5 space-y-1 text-[11.5px] sm:text-xs">
              <li>Submission of online application at National Portal for installation of RTS project/system.</li>
              <li>Submission of application for net-metering and system inspection and upload of the relevant documents on the National Portal of the scheme.</li>
              <li>Provide secure storage of the material of the RTS plant delivered at the premises till handover of the system.</li>
              <li>Provide access to the Roof Top during installation of the plant, operation &amp; maintenance, testing of the plant and equipment and for meter reading from solar meter, inverter etc.</li>
              <li>Provide electricity during plant installation and water for cleaning of the panels.</li>
              <li>Report any malfunctioning of the plant to the Vendor during the warranty period.</li>
              <li>Pay the amount as per the payment schedule as mutually agreed with the vendor, including any additional amount to the second party for any additional work / customization required depending upon the building condition.</li>
            </ol>
          </div>

          <div className="space-y-1.5 pt-1">
            <p className="font-bold underline">The Second Party hereby undertakes to perform the following activities:</p>
            <p className="text-[11.5px] sm:text-xs">
              The Vendor must follow all the standards and safety guidelines prescribed under state regulations and technical standards prescribed by MNRE for RTS projects, failing which the vendor is liable for blacklisting from participation in the govt. project/ scheme and other penal actions in accordance with the law. The responsibility of supply, installation and commissioning of the rooftop solar project/system in complete compliance with MNRE scheme guidelines lies with the Vendor.
            </p>
            <ul className="list-disc pl-5 space-y-1 text-[11.5px] sm:text-xs">
              <li><strong>Site Survey:</strong> Site visit, survey and development of detailed project report for installation of RTS system. This also includes feasibility study of roof, strength of roof and shadow free area. If any additional work or customization is involved for the plant installation as per site condition and requirement of the consumer building, the Vendor shall prepare an estimate and can raise separate invoice including GST in addition to the amount towards standard plant cost. The consumer shall pay the amount for such additional work directly to the Vendor.</li>
              <li><strong>Design &amp; Engineering:</strong> Design of plant along with drawings and selection of components as per standard provided by the DISCOM/SERC/MNRE for best performance and safety of the plant.</li>
              <li><strong>Module and Inverter:</strong> The solar modules, including the solar cells, should be manufactured in India. Both the solar modules and inverters shall conform to the relevant standards and specifications prescribed by MNRE. Any other requirement, viz. star labelling (solar modules), quality control orders and standards &amp; labelling (inverters) etc., shall also be complied.</li>
              <li><strong>Procurement &amp; Supply:</strong> Procurement of complete system as per BIS/IS/IEC standard (whatever applicable) &amp; safety guidelines for installation of rooftop solar plants. The supplied materials should comply with all MNRE standards for release of subsidy.</li>
              <li><strong>Installation &amp; Civil work:</strong> Complete civil work, structure work and electrical work (including drawings) following all the safety and relevant BIS standards.</li>
              <li><strong>Documentation (Technical Catalogues/Warranty Certificates/BIS certificates/other test reports etc):</strong> All such documents shall be provided to the consumer for online uploading and submission of technical specifications, IEC/BIS report, Sr. Nos, Warranty card of Solar Panel &amp; Inverter, Layout &amp; Electrical SLD, Structure Design and Drawing, Cable and other detailed documents.</li>
              <li><strong>Project completion report (PCR):</strong> Assisting the consumer in filling and uploading of signed documents (Consumer &amp; Vendor) on the national portal.</li>
              <li><strong>Warranty:</strong> System warranty certificates should be provided to the consumer. The complete system should be warranted for 5 years from the date of commissioning by DISCOM. Individual component warranty documents provided by the manufacturer shall be provided to the consumer and all possible assistance should be extended to the consumer for claiming the warranty from the manufacturer.</li>
              <li><strong>NET meter &amp; Grid Connectivity:</strong> Net meter supply/procurement, testing and approvals shall be in the scope of vendor. Grid connection of the plant shall be in the scope of the vendor.</li>
              <li><strong>Testing and Commissioning:</strong> The vendor shall be present at the time of testing and commissioning by the DISCOM.</li>
              <li><strong>Operation &amp; Maintenance:</strong> Five (5) years Comprehensive Operation and Maintenance including overhauling, wear and tear and regular checking of healthiness of system at proper interval shall be in the scope of vendor. The vendor shall also educate the consumer on best practices for cleaning of the modules and system maintenance.</li>
              <li><strong>Insurance:</strong> Any insurance cost pertaining to material transfer/storage before commissioning of the system shall be in the scope of the vendor.</li>
              <li><strong>Applicable Standard:</strong> The system must meet the technical standards and specifications notified by MNRE. The vendor is solely responsible to supply component and service which meets the technical standards and specification prescribed by MNRE and State DISCOMs.</li>
              <li><strong>Project/system cost &amp; payment terms:</strong> The cost of the plant and payment schedule should be mutually discussed and decided between the vendor and consumer. The consumer may opt for milestone-based payment to the vendor and the same shall be included in the agreement.</li>
              <li><strong>Dispute:</strong> In-case of any dispute between consumer and vendor (in supply/installation/maintenance of system or payment terms), both parties must settle the same mutually or as per law. MNRE/DISCOM shall not be liable for, and would not be a party to any dispute arising between vendor and consumer.</li>
              <li><strong>Subsidy / Project Related Documents:</strong> Vendor must provide all the documents to consumer and help in uploading the same to National Portal for smooth release of subsidy.</li>
              <li><strong>Performance of Plant:</strong> The Performance Ratio (PR) of Plant must be 75% at the time of commissioning of the project by DISCOM or its authorised agency. Vendor must provide (returnable basis) radiation sensor with valid calibration certificate of any NABL / International laboratory at the time of commissioning / testing of the plant. Vendor must maintain the PR of the plant till warranty of project i.e. 5 years from the date of commissioning.</li>
            </ul>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <p className="font-bold text-slate-900">Mutually Agreed Terms of Payment:</p>
            <p className="text-slate-700 mt-0.5">
              System Capacity: <strong>{kw} kW ({inquiry.meterPhase || 'Single Phase'})</strong>
              {dealAmount > 0 ? ` · Total Agreed Project Cost: ₹ ${dealAmount.toLocaleString('en-IN')}.00 (80% / 20% milestone terms)` : ''}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-300 text-xs">
            <div className="space-y-1">
              <p className="font-bold uppercase">First Party</p>
              <p><strong>NAME:</strong> {customerName}</p>
              <p><strong>ADDRESS:</strong> {customerAddress},</p>
              <p><strong>District:</strong> {customerCity}, <strong>State:</strong> GUJARAT</p>
              <p><strong>Date:</strong> {dateFormatted}</p>
              <div className="pt-6 border-b border-slate-400 w-44" />
              <p className="text-[11px] text-slate-600">Sign:</p>
            </div>

            <div className="space-y-1">
              <p className="font-bold uppercase">Second Party</p>
              <p><strong>Name:</strong> TYPHOON SOLAR SYSTEM</p>
              <p><strong>Address:</strong> TF-330 ANANTA SIGNATURE, Motnath Mahadev Mandir Rd, near DENA CROSSING, Harni, Vadodara,</p>
              <p><strong>Date:</strong> {dateDots}</p>
              <div className="pt-6 border-b border-slate-400 w-44" />
              <p className="text-[11px] text-slate-600">Sign:</p>
            </div>
          </div>

          <p className="text-[11px] italic text-slate-600 pt-2 border-t border-slate-200">
            <strong>Disclaimer:</strong> This agreement is between vendor and consumer and any dispute related to the same shall not involve any third party including MNRE and Distribution Utilities.
          </p>
        </div>
      </div>
    </div>
  );
}
