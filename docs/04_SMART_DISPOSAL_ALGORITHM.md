# Smart Disposal Recommendation Engine Algorithm
## Explainable Rule-Based Lifecycle Decision Support
**Course:** Database Management Systems (CD252IA)  
**Authors:** Amogh H (1RV24CS032) & Brajesh Pai (1RV23CS068)  
**Department of Computer Science & Engineering, RV College of Engineering®**

---

## 1. Algorithmic Philosophy & Justification

In institutional electronic waste management, automated disposal recommendations must be **100% explainable, transparent, and auditable**. Machine learning classifiers or deep neural networks are unsuited for this specific governance task because they act as black-boxes and cannot guarantee that critical environmental safety regulations (e.g. Schedule II of India’s E-Waste Management Rules, 2022) are strictly respected.

EcoLedger implements a **deterministic, hierarchical rule-based decision engine** where human and environmental safety unconditionally overrides economic considerations.

---

## 2. Mathematical Formulations & Input Parameters

### 2.1 Variables & Metrics
Let a registered device $D$ have the following parameters:
- **$A$ (Device Age in Years):** Calculated as:
  $$A = \max\left(0.1, \frac{T_{\text{current}} - T_{\text{purchase}}}{365.25 \times 24 \times 3600}\right)$$
- **$L$ (Typical Category Lifespan in Years):** Looked up from `device_types` (e.g. Laptops = 4.5 yr, Desktops = 6.0 yr, Servers = 5.0 yr, Mobile = 3.0 yr).
- **$C_R$ (Estimated Repair Cost in INR):** Derived from technician diagnostic assessment.
- **$V_D$ (Estimated Current Residual Value in INR):** Market residual valuation.
- **$R_{CV}$ (Repair-Cost/Value Ratio):**
  $$R_{CV} = \begin{cases} \frac{C_R}{V_D} & \text{if } V_D > 0 \\ 1.0 & \text{otherwise} \end{cases}$$
- **$S_C$ (Condition Score):** Integer scale $S_C \in [1, 10]$.
- **$B_H$ (Battery State of Health):** Percentage $B_H \in [0, 100]\%$.
- **$N_R$ (Previous Repair Count):** Number of historical repair work orders.
- **$H$ (Hazard Indicators):** Boolean vector:
  $$H = \langle h_{\text{swollen}}, h_{\text{leakage}}, h_{\text{toxic}}, h_{\text{registered}} \rangle$$

---

## 3. Decision Hierarchy & Rule Formulation

The engine executes in strict sequential priority:

```
[ INCOMING INSPECTION PAYLOAD ]
               │
               ▼
   [ RULE 1: HAZARD CHECK ] ────────► Any safety hazard = TRUE? ──────► [ SPECIAL DISPOSAL ] (Priority 1)
               │ (No Hazards)
               ▼
   [ RULE 2: IRREPARABILITY ] ──────► Ratio > 0.60 OR Score <= 2? ────► [ RECYCLE ] (Priority 2)
               │ (Economically Viable)
               ▼
   [ RULE 3: INTERNAL REPAIR ] ─────► Repair needed & Ratio <= 0.40? ─► [ REPAIR ] (Priority 3)
               │
               ▼
   [ RULE 4: REFURBISHMENT ] ───────► Ratio in (0.40, 0.60] & S >= 4? ─► [ REFURBISH ] (Priority 4)
               │
               ▼
   [ RULE 5: OUTREACH DONATION ] ───► Score >= 7, Ratio <= 0.10, Age >= 2yr? ─► [ DONATE ] (Priority 5)
               │
               ▼
   [ RULE 6: INTERNAL REUSE ] ──────► Score >= 8, Zero Defects, Batt >= 80%? ─► [ REUSE ] (Priority 6)
```

---

## 4. Formal Rule Definitions

### Rule 1: Environmental Safety Override $\implies$ `SPECIAL DISPOSAL`
- **Condition:**
  $$(h_{\text{swollen}} = \text{TRUE}) \lor (h_{\text{leakage}} = \text{TRUE}) \lor (h_{\text{toxic}} = \text{TRUE}) \lor (h_{\text{registered}} = \text{TRUE})$$
- **Rationale:** Physical battery swelling (risk of thermal runaway fire), chemical acid venting, or regulated hazardous heavy metals (mercury, leaded CRT glass).
- **Confidence:** $100.0\%$.

### Rule 2: Beyond Economic or Physical Repair $\implies$ `RECYCLE`
- **Condition:**
  $$(R_{CV} > 0.60) \lor (S_C \le 2) \lor \left(\frac{A}{L} \ge 1.6\right) \lor (N_R \ge 4)$$
- **Rationale:** Repairing the unit exceeds $60\%$ of its total current worth, or severe structural deterioration makes restoration technically impossible. Dispatched for authorized precious metal recovery (Au, Ag, Cu) and PCB dismantling.
- **Confidence:** $95.0\%$.

### Rule 3: Economically Feasible Overhaul $\implies$ `REPAIR`
- **Condition:**
  $$(C_R > 0) \land (R_{CV} \le 0.40) \land (S_C \ge 4) \land \left(\frac{A}{L} < 1.25\right)$$
- **Rationale:** Repair costs are under $40\%$ of value and the device is within normal lifespan. In-house technician repair restores substantial operational utility.
- **Confidence:** $94.0\%$.

### Rule 4: Intermediate Overhaul / Upgrade $\implies$ `REFURBISH`
- **Condition:**
  $$(0.40 < R_{CV} \le 0.60) \land (S_C \ge 4) \land (N_R \le 2)$$
- **Rationale:** Intermediate repair ratio. Upgrading memory or replacing worn cosmetic panels yields an asset suitable for secondary teaching laboratories or kiosks.
- **Confidence:** $88.0\%$.

### Rule 5: Community Social Outreach $\implies$ `DONATE`
- **Condition:**
  $$(S_C \ge 7) \land (R_{CV} \le 0.10) \land (A \ge 2.0)$$
- **Rationale:** Unit is in good working order with minimal repair needed. While superseded by newer institutional machines, it is valuable for rural schools and educational trusts.
- **Confidence:** $92.0\%$.

### Rule 6: Immediate Department Reallocation $\implies$ `REUSE`
- **Condition:**
  $$(S_C \ge 8) \land (C_R = 0) \land (B_H \ge 80\% \lor B_H \text{ is NULL})$$
- **Rationale:** Equipment passes 100% functional benchmarks with pristine physical status. Reallocated immediately to active department custody.
- **Confidence:** $98.0\%$.

---

## 5. Output Data Structure

Every recommendation produces an auditable record logged to relational store `recommendations`:
```json
{
  "reco_id": "REC-001",
  "device_id": "DEV-2026-0001",
  "inspection_id": "INSP-001",
  "recommendation_type": "REPAIR",
  "confidence_score": 94.5,
  "repair_cost_ratio": 0.1500,
  "reasoning": "Device is within standard lifespan (age 4.5 yr vs typical 4.5 yr). Repair cost is 15.0% of estimated value, well under the 40.0% threshold. Repair is economically justified.",
  "generated_at": "2026-11-29T12:00:00.000Z"
}
```
