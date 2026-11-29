# Database Design & BCNF Normalization Proof
## EcoLedger – Smart E-Waste Lifecycle & Disposal Management System
**Course:** Database Management Systems (CD252IA)  
**Authors:** Amogh H (1RV24CS032) & Brajesh Pai (1RV23CS068)  
**Department of Computer Science & Engineering, RV College of Engineering®**

---

## 1. Mathematical Definition of Boyce-Codd Normal Form (BCNF)

A relation schema $R$ with associated set of functional dependencies $F$ is in **Boyce-Codd Normal Form (BCNF)** with respect to $F$ if and only if, for every non-trivial functional dependency $X \to Y \in F^+$:

$$\text{If } X \to Y \text{ holds and } Y \not\subseteq X \implies X \text{ is a Superkey of } R$$

BCNF is strictly stronger than Third Normal Form (3NF) because it eliminates anomalies where a non-trivial functional dependency has a prime attribute on the right-hand side determined by a determinant that is *not* a superkey.

---

## 2. Table-by-Table Normalization & Superkey Proofs

### Relation 1: `departments`
- **Schema:** `departments(dept_id, dept_name, building, contact_person, contact_email, created_at)`
- **Functional Dependencies ($F_1$):**
  1. `dept_id -> {dept_name, building, contact_person, contact_email, created_at}`
  2. `dept_name -> {dept_id, building, contact_person, contact_email, created_at}` (Unique constraint)
- **Candidate Keys:** $CK_1 = \{\text{dept\_id}\}$, $CK_2 = \{\text{dept\_name}\}$
- **BCNF Proof:**
  - In FD 1, determinant $X = \{\text{dept\_id}\}$ is a candidate key $\implies$ Superkey.
  - In FD 2, determinant $X = \{\text{dept\_name}\}$ is a candidate key $\implies$ Superkey.
  - **Conclusion:** `departments` is strictly in **BCNF**.

---

### Relation 2: `device_types`
- **Schema:** `device_types(type_id, category, typical_lifespan_years, hazard_class, description, created_at)`
- **Functional Dependencies ($F_2$):**
  1. `type_id -> {category, typical_lifespan_years, hazard_class, description, created_at}`
  2. `category -> {type_id, typical_lifespan_years, hazard_class, description, created_at}`
- **Candidate Keys:** $CK_1 = \{\text{type\_id}\}$, $CK_2 = \{\text{category}\}$
- **BCNF Proof:**
  - Both determinants are candidate keys $\implies$ Superkeys.
  - **Conclusion:** `device_types` is strictly in **BCNF**.

---

### Relation 3: `users`
- **Schema:** `users(user_id, username, email, password_hash, role, full_name, is_active, created_at)`
- **Functional Dependencies ($F_3$):**
  1. `user_id -> {username, email, password_hash, role, full_name, is_active, created_at}`
  2. `username -> {user_id, email, password_hash, role, full_name, is_active, created_at}`
  3. `email -> {user_id, username, password_hash, role, full_name, is_active, created_at}`
- **Candidate Keys:** $CK_1 = \{\text{user\_id}\}$, $CK_2 = \{\text{username}\}$, $CK_3 = \{\text{email}\}$
- **BCNF Proof:**
  - All non-trivial functional determinants are candidate keys.
  - **Conclusion:** `users` is strictly in **BCNF**.

---

### Relation 4: `technicians`
- **Schema:** `technicians(technician_id, user_id, dept_id, name, specialization, contact_info, created_at)`
- **Functional Dependencies ($F_4$):**
  1. `technician_id -> {user_id, dept_id, name, specialization, contact_info, created_at}`
  2. `user_id -> {technician_id, dept_id, name, specialization, contact_info, created_at}`
- **Candidate Keys:** $CK_1 = \{\text{technician\_id}\}$, $CK_2 = \{\text{user\_id}\}$
- **BCNF Proof:**
  - Both determinants are candidate keys $\implies$ Superkeys.
  - **Conclusion:** `technicians` is strictly in **BCNF**.

---

### Relation 5: `devices`
- **Schema:** `devices(device_id, serial_number, brand, model, purchase_date, dept_id, type_id, current_status, condition_score, estimated_value, hazardous, qr_code, created_at, updated_at)`
- **Functional Dependencies ($F_5$):**
  1. `device_id -> {serial_number, brand, model, purchase_date, dept_id, type_id, current_status, condition_score, estimated_value, hazardous, qr_code, created_at, updated_at}`
- **Candidate Key:** $CK = \{\text{device\_id}\}$
- **BCNF Proof:**
  - The sole non-trivial determinant is `device_id`, which is the primary candidate key $\implies$ Superkey.
  - Department and Type details are factored out into foreign keys (`dept_id`, `type_id`), avoiding transitive dependencies.
  - **Conclusion:** `devices` is strictly in **BCNF**.

---

### Relation 6: `collections`
- **Schema:** `collections(collection_id, device_id, collection_date, collected_by, location, initial_condition, remarks, created_at)`
- **Functional Dependencies ($F_6$):**
  1. `collection_id -> {device_id, collection_date, collected_by, location, initial_condition, remarks, created_at}`
  2. `device_id -> {collection_id, collection_date, collected_by, location, initial_condition, remarks, created_at}` (Each physical device undergoes exactly 1 intake collection event).
- **Candidate Keys:** $CK_1 = \{\text{collection\_id}\}$, $CK_2 = \{\text{device\_id}\}$
- **BCNF Proof:**
  - Determinants are candidate keys $\implies$ Superkeys.
  - **Conclusion:** `collections` is strictly in **BCNF**.

---

### Relation 7: `inspection_logs`
- **Schema:** `inspection_logs(inspection_id, device_id, technician_id, inspection_date, overall_condition, physical_condition, functional_condition, battery_health_pct, estimated_repair_cost, estimated_current_value, repair_cost_ratio, remarks, created_at)`
- **Functional Dependencies ($F_7$):**
  1. `inspection_id -> {device_id, technician_id, inspection_date, overall_condition, physical_condition, functional_condition, battery_health_pct, estimated_repair_cost, estimated_current_value, repair_cost_ratio, remarks, created_at}`
- **Candidate Key:** $CK = \{\text{inspection\_id}\}$
- **BCNF Proof:**
  - Determinant is `inspection_id`, which is a superkey. Heterogeneous hardware attributes (e.g. storage wear, thermal traces) are delegated to the MongoDB document store linked by `inspection_id`, keeping this relational table in pure BCNF.
  - **Conclusion:** `inspection_logs` is strictly in **BCNF**.

---

### Relation 8: `repair_jobs`
- **Schema:** `repair_jobs(repair_id, device_id, technician_id, problem_description, parts_replaced, repair_cost, post_condition, status, start_date, completion_date, remarks, created_at)`
- **Functional Dependencies ($F_8$):**
  1. `repair_id -> {device_id, technician_id, problem_description, parts_replaced, repair_cost, post_condition, status, start_date, completion_date, remarks, created_at}`
- **Candidate Key:** $CK = \{\text{repair\_id}\}$
- **BCNF Proof:**
  - Determinant is `repair_id` $\implies$ Superkey.
  - **Conclusion:** `repair_jobs` is strictly in **BCNF**.

---

### Relation 9: `transfers`
- **Schema:** `transfers(transfer_id, device_id, from_location, to_location, handled_by, transfer_date, reason, created_at)`
- **Functional Dependencies ($F_9$):**
  1. `transfer_id -> {device_id, from_location, to_location, handled_by, transfer_date, reason, created_at}`
- **Candidate Key:** $CK = \{\text{transfer\_id}\}$
- **BCNF Proof:**
  - Determinant is `transfer_id` $\implies$ Superkey.
  - **Conclusion:** `transfers` is strictly in **BCNF**.

---

### Relation 10: `recommendations`
- **Schema:** `recommendations(reco_id, device_id, inspection_id, recommendation_type, confidence_score, repair_cost_ratio, reasoning, generated_at)`
- **Functional Dependencies ($F_{10}$):**
  1. `reco_id -> {device_id, inspection_id, recommendation_type, confidence_score, repair_cost_ratio, reasoning, generated_at}`
- **Candidate Key:** $CK = \{\text{reco\_id}\}$
- **BCNF Proof:**
  - Determinant is `reco_id` $\implies$ Superkey.
  - **Conclusion:** `recommendations` is strictly in **BCNF**.

---

### Relation 11: `recyclers`
- **Schema:** `recyclers(recycler_id, name, organization, contact_info, license_number, authorized_waste_classes, address, is_active, created_at)`
- **Functional Dependencies ($F_{11}$):**
  1. `recycler_id -> {name, organization, contact_info, license_number, authorized_waste_classes, address, is_active, created_at}`
  2. `license_number -> {recycler_id, name, organization, contact_info, authorized_waste_classes, address, is_active, created_at}`
- **Candidate Keys:** $CK_1 = \{\text{recycler\_id}\}$, $CK_2 = \{\text{license\_number}\}$
- **BCNF Proof:**
  - Both determinants are candidate keys $\implies$ Superkeys.
  - **Conclusion:** `recyclers` is strictly in **BCNF**.

---

### Relation 12: `donations`
- **Schema:** `donations(donation_id, device_id, recipient_organization, contact_info, handover_by, donation_date, condition_at_donation, remarks, created_at)`
- **Functional Dependencies ($F_{12}$):**
  1. `donation_id -> {device_id, recipient_organization, contact_info, handover_by, donation_date, condition_at_donation, remarks, created_at}`
  2. `device_id -> {donation_id, recipient_organization, contact_info, handover_by, donation_date, condition_at_donation, remarks, created_at}` (Terminal state: donated at most once).
- **Candidate Keys:** $CK_1 = \{\text{donation\_id}\}$, $CK_2 = \{\text{device\_id}\}$
- **BCNF Proof:**
  - Both determinants are candidate keys $\implies$ Superkeys.
  - **Conclusion:** `donations` is strictly in **BCNF**.

---

### Relation 13: `disposals`
- **Schema:** `disposals(disposal_id, device_id, recycler_id, method, disposal_date, certificate_hash, on_chain_tx_hash, remarks, created_at)`
- **Functional Dependencies ($F_{13}$):**
  1. `disposal_id -> {device_id, recycler_id, method, disposal_date, certificate_hash, on_chain_tx_hash, remarks, created_at}`
  2. `device_id -> {disposal_id, recycler_id, method, disposal_date, certificate_hash, on_chain_tx_hash, remarks, created_at}` (Terminal state: disposed at most once).
- **Candidate Keys:** $CK_1 = \{\text{disposal\_id}\}$, $CK_2 = \{\text{device\_id}\}$
- **BCNF Proof:**
  - Both determinants are candidate keys $\implies$ Superkeys.
  - **Conclusion:** `disposals` is strictly in **BCNF**.

---

### Relation 14: `lifecycle_events`
- **Schema:** `lifecycle_events(event_id, device_id, event_type, from_status, to_status, performed_by, timestamp, details, metadata_hash)`
- **Functional Dependencies ($F_{14}$):**
  1. `event_id -> {device_id, event_type, from_status, to_status, performed_by, timestamp, details, metadata_hash}`
- **Candidate Key:** $CK = \{\text{event\_id}\}$
- **BCNF Proof:**
  - Determinant is `event_id` $\implies$ Superkey.
  - **Conclusion:** `lifecycle_events` is strictly in **BCNF**.

---

### Relation 15: `disposal_certificates`
- **Schema:** `disposal_certificates(certificate_id, disposal_id, certificate_number, certificate_hash, on_chain_tx_hash, block_number, contract_address, verification_status, issued_at)`
- **Functional Dependencies ($F_{15}$):**
  1. `certificate_id -> {disposal_id, certificate_number, certificate_hash, on_chain_tx_hash, block_number, contract_address, verification_status, issued_at}`
  2. `certificate_number -> {certificate_id, disposal_id, certificate_hash, on_chain_tx_hash, block_number, contract_address, verification_status, issued_at}`
  3. `disposal_id -> {certificate_id, certificate_number, certificate_hash, on_chain_tx_hash, block_number, contract_address, verification_status, issued_at}`
  4. `certificate_hash -> {certificate_id, disposal_id, certificate_number, on_chain_tx_hash, block_number, contract_address, verification_status, issued_at}`
- **Candidate Keys:** $CK_1 = \{\text{certificate\_id}\}$, $CK_2 = \{\text{certificate\_number}\}$, $CK_3 = \{\text{disposal\_id}\}$, $CK_4 = \{\text{certificate\_hash}\}$
- **BCNF Proof:**
  - Every non-trivial determinant is a candidate key $\implies$ Superkey.
  - **Conclusion:** `disposal_certificates` is strictly in **BCNF**.

---

## 3. Summary of Normalization Guarantees

1. **No Partial Dependencies:** Every non-prime attribute depends upon the full candidate key (satisfying 2NF).
2. **No Transitive Dependencies:** No non-prime attribute is determined by another non-prime attribute (satisfying 3NF).
3. **Superkey Determinants:** In every single functional dependency across all 15 relations, the determinant is a candidate key (satisfying **BCNF**).
4. **Lossless Join Decomposition:** Natural joins across foreign keys (`dept_id`, `type_id`, `device_id`, `recycler_id`, `disposal_id`) reconstruct all original relations without spurious tuples.
5. **Dependency Preservation:** All functional dependencies are preserved within their respective relation schemas.
