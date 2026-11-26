SET session_replication_role = replica;

--
-- PostgreSQL database dump
--

-- \restrict tOCbhjfPfI1P4r7n4aInpsMr3CGES1CjPOniiONdhr6M1xfuIlJCXzuZ3gBxjTH

-- Dumped from database version 17.11
-- Dumped by pg_dump version 17.11

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: users; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: businesses; Type: TABLE DATA; Schema: business; Owner: postgres
--



--
-- Data for Name: persons; Type: TABLE DATA; Schema: iam; Owner: postgres
--



--
-- Data for Name: user_accounts; Type: TABLE DATA; Schema: iam; Owner: postgres
--



--
-- Data for Name: operation_attempts; Type: TABLE DATA; Schema: system; Owner: postgres
--



--
-- Data for Name: staff_members; Type: TABLE DATA; Schema: team; Owner: postgres
--



--
-- Data for Name: absence_requests; Type: TABLE DATA; Schema: absence; Owner: postgres
--



--
-- Data for Name: absence_events; Type: TABLE DATA; Schema: absence; Owner: postgres
--



--
-- Data for Name: resource_allocations; Type: TABLE DATA; Schema: availability; Owner: postgres
--



--
-- Data for Name: booking_policy_versions; Type: TABLE DATA; Schema: business; Owner: postgres
--



--
-- Data for Name: client_profiles; Type: TABLE DATA; Schema: clients; Owner: postgres
--



--
-- Data for Name: reservations; Type: TABLE DATA; Schema: booking; Owner: postgres
--



--
-- Data for Name: attendances; Type: TABLE DATA; Schema: attendance; Owner: postgres
--



--
-- Data for Name: attendance_corrections; Type: TABLE DATA; Schema: attendance; Owner: postgres
--



--
-- Data for Name: attendance_events; Type: TABLE DATA; Schema: attendance; Owner: postgres
--



--
-- Data for Name: audit_log_entries; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: custom_oauth_providers; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: flow_state; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: identities; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: instances; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: oauth_clients; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: sessions; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: mfa_amr_claims; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: mfa_factors; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: mfa_challenges; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: mfa_recovery_code_sets; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: mfa_recovery_codes; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: oauth_authorizations; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: oauth_client_states; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: oauth_consents; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: one_time_tokens; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: refresh_tokens; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: sso_providers; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: saml_providers; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: saml_relay_states; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: scim_tokens; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: scim_users; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: sso_domains; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: webauthn_challenges; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: webauthn_credentials; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: service_categories; Type: TABLE DATA; Schema: catalog; Owner: postgres
--



--
-- Data for Name: services; Type: TABLE DATA; Schema: catalog; Owner: postgres
--



--
-- Data for Name: allocation_service_requirements; Type: TABLE DATA; Schema: availability; Owner: postgres
--



--
-- Data for Name: business_guards; Type: TABLE DATA; Schema: availability; Owner: postgres
--



--
-- Data for Name: commitment_conflicts; Type: TABLE DATA; Schema: availability; Owner: postgres
--



--
-- Data for Name: guest_credentials; Type: TABLE DATA; Schema: booking; Owner: postgres
--



--
-- Data for Name: guest_delivery_envelopes; Type: TABLE DATA; Schema: booking; Owner: postgres
--



--
-- Data for Name: guest_recovery_cases; Type: TABLE DATA; Schema: booking; Owner: postgres
--



--
-- Data for Name: reservation_events; Type: TABLE DATA; Schema: booking; Owner: postgres
--



--
-- Data for Name: service_terms_versions; Type: TABLE DATA; Schema: catalog; Owner: postgres
--



--
-- Data for Name: reservation_items; Type: TABLE DATA; Schema: booking; Owner: postgres
--



--
-- Data for Name: booking_policy_states; Type: TABLE DATA; Schema: business; Owner: postgres
--



--
-- Data for Name: business_date_exceptions; Type: TABLE DATA; Schema: business; Owner: postgres
--



--
-- Data for Name: business_date_exception_intervals; Type: TABLE DATA; Schema: business; Owner: postgres
--



--
-- Data for Name: business_hours_configs; Type: TABLE DATA; Schema: business; Owner: postgres
--



--
-- Data for Name: business_hours_intervals; Type: TABLE DATA; Schema: business; Owner: postgres
--



--
-- Data for Name: cashboxes; Type: TABLE DATA; Schema: cash; Owner: postgres
--



--
-- Data for Name: cash_sessions; Type: TABLE DATA; Schema: cash; Owner: postgres
--



--
-- Data for Name: settlements; Type: TABLE DATA; Schema: econ; Owner: postgres
--



--
-- Data for Name: expense_obligations; Type: TABLE DATA; Schema: obligations; Owner: postgres
--



--
-- Data for Name: sales; Type: TABLE DATA; Schema: sales; Owner: postgres
--



--
-- Data for Name: money_operations; Type: TABLE DATA; Schema: money; Owner: postgres
--



--
-- Data for Name: cash_movements; Type: TABLE DATA; Schema: cash; Owner: postgres
--



--
-- Data for Name: checkouts; Type: TABLE DATA; Schema: checkout; Owner: postgres
--



--
-- Data for Name: client_account_links; Type: TABLE DATA; Schema: clients; Owner: postgres
--



--
-- Data for Name: client_contacts; Type: TABLE DATA; Schema: clients; Owner: postgres
--



--
-- Data for Name: client_notes; Type: TABLE DATA; Schema: clients; Owner: postgres
--



--
-- Data for Name: order_credentials; Type: TABLE DATA; Schema: clients; Owner: postgres
--



--
-- Data for Name: corrections; Type: TABLE DATA; Schema: corrections; Owner: postgres
--



--
-- Data for Name: courses; Type: TABLE DATA; Schema: courses; Owner: postgres
--



--
-- Data for Name: course_events; Type: TABLE DATA; Schema: courses; Owner: postgres
--



--
-- Data for Name: course_sessions; Type: TABLE DATA; Schema: courses; Owner: postgres
--



--
-- Data for Name: course_session_events; Type: TABLE DATA; Schema: courses; Owner: postgres
--



--
-- Data for Name: agreements; Type: TABLE DATA; Schema: econ; Owner: postgres
--



--
-- Data for Name: agreement_versions; Type: TABLE DATA; Schema: econ; Owner: postgres
--



--
-- Data for Name: estimates; Type: TABLE DATA; Schema: econ; Owner: postgres
--



--
-- Data for Name: settlement_adjustments; Type: TABLE DATA; Schema: econ; Owner: postgres
--



--
-- Data for Name: settlement_sources; Type: TABLE DATA; Schema: econ; Owner: postgres
--



--
-- Data for Name: role_assignments; Type: TABLE DATA; Schema: iam; Owner: postgres
--



--
-- Data for Name: access_sessions; Type: TABLE DATA; Schema: iam; Owner: postgres
--



--
-- Data for Name: account_invitations; Type: TABLE DATA; Schema: iam; Owner: postgres
--



--
-- Data for Name: account_recovery_cases; Type: TABLE DATA; Schema: iam; Owner: postgres
--



--
-- Data for Name: account_security_states; Type: TABLE DATA; Schema: iam; Owner: postgres
--



--
-- Data for Name: capability_grants; Type: TABLE DATA; Schema: iam; Owner: postgres
--



--
-- Data for Name: client_access_sessions; Type: TABLE DATA; Schema: iam; Owner: postgres
--



--
-- Data for Name: client_identity_states; Type: TABLE DATA; Schema: iam; Owner: postgres
--



--
-- Data for Name: client_operations; Type: TABLE DATA; Schema: iam; Owner: postgres
--



--
-- Data for Name: client_phone_change_states; Type: TABLE DATA; Schema: iam; Owner: postgres
--



--
-- Data for Name: client_recovery_codes; Type: TABLE DATA; Schema: iam; Owner: postgres
--



--
-- Data for Name: client_recovery_operations; Type: TABLE DATA; Schema: iam; Owner: postgres
--



--
-- Data for Name: client_security_events; Type: TABLE DATA; Schema: iam; Owner: postgres
--



--
-- Data for Name: credential_operations; Type: TABLE DATA; Schema: iam; Owner: postgres
--



--
-- Data for Name: staff_role_states; Type: TABLE DATA; Schema: iam; Owner: postgres
--



--
-- Data for Name: user_context_preferences; Type: TABLE DATA; Schema: iam; Owner: postgres
--



--
-- Data for Name: items; Type: TABLE DATA; Schema: inventory; Owner: postgres
--



--
-- Data for Name: locations; Type: TABLE DATA; Schema: inventory; Owner: postgres
--



--
-- Data for Name: counts; Type: TABLE DATA; Schema: inventory; Owner: postgres
--



--
-- Data for Name: movements; Type: TABLE DATA; Schema: inventory; Owner: postgres
--



--
-- Data for Name: adjustments; Type: TABLE DATA; Schema: inventory; Owner: postgres
--



--
-- Data for Name: commitments; Type: TABLE DATA; Schema: inventory; Owner: postgres
--



--
-- Data for Name: consumptions; Type: TABLE DATA; Schema: inventory; Owner: postgres
--



--
-- Data for Name: entries; Type: TABLE DATA; Schema: inventory; Owner: postgres
--



--
-- Data for Name: location_access; Type: TABLE DATA; Schema: inventory; Owner: postgres
--



--
-- Data for Name: minimums; Type: TABLE DATA; Schema: inventory; Owner: postgres
--



--
-- Data for Name: positions; Type: TABLE DATA; Schema: inventory; Owner: postgres
--



--
-- Data for Name: money_allocations; Type: TABLE DATA; Schema: money; Owner: postgres
--



--
-- Data for Name: money_components; Type: TABLE DATA; Schema: money; Owner: postgres
--



--
-- Data for Name: money_reconciliations; Type: TABLE DATA; Schema: money; Owner: postgres
--



--
-- Data for Name: refund_attributions; Type: TABLE DATA; Schema: money; Owner: postgres
--



--
-- Data for Name: obligation_payments; Type: TABLE DATA; Schema: obligations; Owner: postgres
--



--
-- Data for Name: product_orders; Type: TABLE DATA; Schema: orders; Owner: postgres
--



--
-- Data for Name: order_lines; Type: TABLE DATA; Schema: orders; Owner: postgres
--



--
-- Data for Name: sale_lines; Type: TABLE DATA; Schema: sales; Owner: postgres
--



--
-- Data for Name: buckets; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: bucket_lifecycle_states; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: buckets_analytics; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: buckets_vectors; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: lifecycle_abandoned_artifacts; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: objects; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: s3_multipart_uploads; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: s3_multipart_uploads_parts; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: vector_indexes; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: audit_events; Type: TABLE DATA; Schema: system; Owner: postgres
--



--
-- Data for Name: professional_profiles; Type: TABLE DATA; Schema: team; Owner: postgres
--



--
-- Data for Name: staff_date_exceptions; Type: TABLE DATA; Schema: team; Owner: postgres
--



--
-- Data for Name: staff_date_exception_intervals; Type: TABLE DATA; Schema: team; Owner: postgres
--



--
-- Data for Name: staff_effective_unavailability; Type: TABLE DATA; Schema: team; Owner: postgres
--



--
-- Data for Name: staff_relationship_periods; Type: TABLE DATA; Schema: team; Owner: postgres
--



--
-- Data for Name: staff_weekly_schedules; Type: TABLE DATA; Schema: team; Owner: postgres
--



--
-- Data for Name: staff_schedule_intervals; Type: TABLE DATA; Schema: team; Owner: postgres
--



--
-- Data for Name: staff_service_sets; Type: TABLE DATA; Schema: team; Owner: postgres
--



--
-- Data for Name: staff_service_assignments; Type: TABLE DATA; Schema: team; Owner: postgres
--



--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE SET; Schema: auth; Owner: supabase_auth_admin
--

SELECT pg_catalog.setval('"auth"."refresh_tokens_id_seq"', 1, false);


--
-- PostgreSQL database dump complete
--

-- \unrestrict tOCbhjfPfI1P4r7n4aInpsMr3CGES1CjPOniiONdhr6M1xfuIlJCXzuZ3gBxjTH

RESET ALL;
