# RBAC
Roles: super_admin (*), branch_manager, operations, rider, support, customer, merchant.
Permission map: shared/constants/index.js. Enforced by backend middleware on every route;
frontend nav hiding is cosmetic only. Ownership scoping: customers/merchants see own shipments,
riders see assigned, branch managers see their branch. Public tracking is field-filtered.
