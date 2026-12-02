# Midland Aerospace and the quotation market

**Research date: 20 November 2026. Vacancy, role profile and manufacturing scope checked again on 2 December 2026.** Drawing Desk explores a decision an estimator faces before pricing a job: are the customer’s drawing, enquiry and supporting specifications consistent enough to proceed, or is a clarification needed? NTU describes this need in a 32-month project with Midland Aerospace. The company’s public pages provide context for the question. The examples in Drawing Desk are independently authored. [NTU vacancy](https://vacancies.ntu.ac.uk/Job/JobDetail?JobId=2643) · [KTP project description](https://iuk-ktp.org.uk/job/ai-automation-solutions-developer/)

## The manufacturing business

Midland Aerospace manufactures precision components and assemblies in Sutton-in-Ashfield. Its core commercial aerospace markets include aftermarket spares and Airbus passenger-to-freighter conversions. The company reports that exports account for over 70% of sales. It joined the Calder Group in 2008 and received a King’s Award for Enterprise in International Trade in 2025. [Company overview](https://www.midlandaerospace.com/) · [Company award announcement](https://www.midlandaerospace.com/documents/KA_Press_Release.pdf)

Customers can bring their own designs for manufacture. Midland offers machining, fabrication, heat treatment, chemical processing, painting, non-destructive testing and assembly. Its inspection team checks both work in progress and completed parts. It also supports urgent aircraft-on-ground requests from estimating through manufacture. An estimator may therefore need to identify a finishing or inspection requirement in the customer’s written notes as well as recognise features on a drawing. That last point is a design inference from the published services. [Capabilities and services](https://www.midlandaerospace.com/capabilities-and-services/) · [About Midland](https://www.midlandaerospace.com/about-us/)

### What the public material establishes about quotations

| Public evidence | Consequence for this demonstration |
| --- | --- |
| Buyers provide drawings, specifications and instructions. The supply terms distinguish a seller’s quotation from formal acceptance of an order. | Let the reviewer trace a requirement across a drawing and an enquiry. Label the result as preparation for estimating. [Supply terms, §§3.2 and 5.2](https://www.midlandaerospace.com/documents/conditions-of-supply.pdf) |
| Midland describes a three-stream contract review for purchase orders. It does not name the streams or publish the sequence for reviewing incoming enquiries. | Keep any simulated review steps explicit. Their names and sequence are product design choices. [Project management services](https://www.midlandaerospace.com/capabilities-and-services/) |
| The purchase terms discuss supplier quality documentation and traceability. In those terms Midland is the **buyer**. | Treat these clauses as evidence of the wider information environment. Only the fictional customer’s stated requirements apply to the sample enquiry. [Purchase terms, §§1 and 5](https://www.midlandaerospace.com/documents/conditions-of-purchase.pdf) |
| Midland publishes sales, engineering, production and quality contacts. | Different people may need the same evidence to answer different questions. The public directory establishes functions, while authority to approve a real quotation would require discovery with staff. [Contact directory](https://www.midlandaerospace.com/contact/) |

### A real example of why document identity matters

At the review date, two routes on the company website led to heat-treatment certificates with different numbers and expiry dates. The Approvals page linked a certificate expiring **31 August 2026**. The Documents page linked one expiring **29 February 2028**. Both certificates refer readers to the qualified manufacturers list for the applicable service scope. A reviewer seeing only the earlier PDF could draw the wrong conclusion about current cover. A useful review tool keeps the source, date and scope visible and refers competing records to a qualified reviewer. [Certificate linked from Approvals](https://www.midlandaerospace.com/documents/Certificate_Nadcap_Heat_Treating.pdf) · [Certificate linked from Documents](https://www.midlandaerospace.com/documents/certificate-HT-LETTER.pdf)

## How the evidence shaped version 1.1

Midland publicly identifies Airbus aftermarket spares and passenger-to-freighter conversions as core markets. NTU names Airbus, Boeing and aftermarket opportunities as growth targets. The supplier offers multiple manufacturing and inspection processes against customer design data, so a legible part number alone cannot establish what the customer has requested. The KTP brief also calls for technical validation, information retrieval, workflow integration and knowledge transfer. [Midland overview](https://www.midlandaerospace.com/) · [Manufacturing services](https://www.midlandaerospace.com/capabilities-and-services/) · [NTU vacancy](https://vacancies.ntu.ac.uk/Job/JobDetail?JobId=2643) · [Formal role profile](https://vacancies.ntu.ac.uk/Job/GetJobAdvertDocument?Id=8412&JobId=2643)

In the demo, a reviewer can compare the requested version and finish with the drawing, see a specific disagreement, and prepare a question with both readings. The queue directs the next reviewer to the source evidence, a customer response or estimating intake as appropriate. The sample routes to Engineering, Quality and Commercial are design assumptions. Validating them would require observing those teams, measuring baseline review time and asking a second reviewer to independently adjudicate missed requirements.

Bending Spoons uses a prominent opening statement followed by concrete product examples, strong contrast between sections and selective typographic emphasis. Drawing Desk adapts that sequence into a short introduction, a live queue and source evidence. Both entry routes are visible immediately. Static, responsive artwork and self-hosted fonts keep the opening independent of an animation library. Responsive image selection, native links, optional short transitions and reduced-motion support serve the review task. [Bending Spoons homepage](https://bendingspoons.com/)

## Manufacturers with overlapping capabilities

The comparison uses the organisations’ published services. It establishes overlap relevant to a buyer choosing a supplier. Tender participation, win rates, relative pricing and use of particular quoting software would require separate evidence.

| Manufacturer | Where its offering overlaps | Implication for the product |
| --- | --- | --- |
| Ford Aerospace | UK supplier of make-to-print components and legacy spares, including short runs of machined parts. | Retain the requested quantity and part identity alongside technical requirements. A drawing alone does not describe a complete enquiry. [Ford Aerospace components](https://www.ford-aerospace.com/components/) |
| Brookhouse Aerospace | Manufactures metal and composite detail parts and assemblies, with engineering, treatment, inspection and testing capabilities. | Make an extra process or evidence requirement easy to find in a drawing note or specification. [Brookhouse capabilities](https://brookhouse-aerospace.com/what-we-do/) |
| Marshall Aerospace | Provides finished parts and subassemblies, combining machining, sheet metal, treatment, paint and inspection at a Cambridge facility. Its maintenance work also creates time-sensitive demand for parts. | A reviewer needs to know which technical question is still open before promising delivery. [Marshall manufacturing](https://marshalladg.com/en/manufacturing/parts-components) |

## Software alternatives

These are comparisons of published product scope. They provide useful benchmarks for a build-or-buy investigation. No supplier trial, procurement assessment or performance comparison was conducted.

| Product | What the vendor documents | Design choice for Drawing Desk |
| --- | --- | --- |
| Paperless Parts | Analyses CAD geometry to drive routing and costing, supports shop-specific pricing templates, and flags possible manufacturing issues. | Keep commercial assumptions separate from the evidence used to interpret a requirement. An industrial cost estimate needs local rates and process knowledge. [Pricing and costing](https://www.paperlessparts.com/pricing-costing-automation/) |
| Werk24 | Documents a structured representation of dimensions across multiple drawing conventions and exposes related features for tolerances, title blocks and revision tables. | Link an extracted value to its source and restrict claims to the conventions actually tested. Specialist extraction is a candidate component in a larger workflow. [Measures documentation](https://docs.werk24.io/features/measures.html) |
| DigiFabster | Accepts CAD models for automated feature recognition and configurable pricing. Its documented manual-review mode covers non-CAD submissions such as PDFs and images. | Give reviewers a meaningful outcome when the evidence cannot support a decision. A documented clarification can move a job forward. [Instant quoting and manual review](https://digifabster.com/products/instant-quoting-solution/) |

For the vacancy, the useful question is how these capabilities fit together when an actual enquiry contains several documents. Drawing Desk focuses on the point where a person can check the evidence, identify conflicts and decide what an estimator still needs. Measuring the time saved or the number of omissions caught would require comparable jobs and independent human review. [Official role profile](https://vacancies.ntu.ac.uk/Job/GetJobAdvertDocument?Id=8412&JobId=2643)

## Public site coverage

| Public section checked | Material reviewed |
| --- | --- |
| [Home](https://www.midlandaerospace.com/) | Markets, customer groups, group context, location and export exposure. |
| [About us](https://www.midlandaerospace.com/about-us/) | Supply-chain services, AOG, technical capabilities, stated approvals and Armed Forces Covenant. |
| [Capabilities and services](https://www.midlandaerospace.com/capabilities-and-services/) | All nine service descriptions, covering project management through final inspection. |
| [Approvals](https://www.midlandaerospace.com/approvals/) | Quality management, Part 21(g) manufacture from customer design data, and published special-process certificate links. |
| [Vacancies](https://www.midlandaerospace.com/vacancies/) | The linked five-axis CNC programmer profile. NTU publishes the KTP profile separately. |
| [Documents](https://www.midlandaerospace.com/documents/) | Nine certificate or scope PDFs, the Calder code of conduct, eight policies or pledges, purchase and supply terms, and an award release. The corporate video link was reachable. |
| [Contact](https://www.midlandaerospace.com/contact/) | Site location and departmental functions, including sales, engineering, production and quality. |

Across the navigation sections, 24 distinct PDF URLs returned documents. One additional AS9100 image link returned a 404; the document-index link opened the certificate. The review checked linked documents for relevance and examined the pertinent commercial clauses and certificate dates. It did not include a formal certification audit, video footage, interviews, private systems or drafts outside the public navigation. The site supplied no XML sitemap at its standard address.
