import type { ModuleMap } from "../types";

/**
 * Links come from `scripts/java-imports.mjs`, run on a checkout of StockSphere
 * at REVISION:
 *
 *   node scripts/java-imports.mjs <checkout> backend/src/main/java/com/stocksphere \
 *     auth/controller auth/dto dashboard/controller dashboard/dto \
 *     product/controller product/dto product/entity shop/controller shop/dto \
 *     shop/entity stockmovement/controller stockmovement/dto \
 *     stockmovement/entity stocktransfer/controller stocktransfer/dto \
 *     user/entity common StockSphereApplication.java \
 *     config/ProductionSafetyValidator.java config/db
 *
 * A link means the class names the other in its code, through an import or by
 * sitting in the same package. The script stops with an error on anything it
 * cannot follow. Spring wiring done outside the code is not seen.
 *
 * Left out of the map: the controllers (each one calls one service), the
 * entities and enums, request and response DTOs, the `common` package, and
 * three startup classes that no other class uses (StockSphereApplication,
 * ProductionSafetyValidator and LegacyPriceColumnCleanupRunner).
 *
 * Descriptions are written from reading each file at that revision.
 * Re-run both before changing the revision.
 */
export const stocksphereBackendMap: ModuleMap = {
  projectId: "stocksphere",
  scope: "the backend's services, repositories and security",
  folder: "backend/src/main/java/com/stocksphere",
  revision: "12a9d850567648a65895bac250ed6d7bb96973c2",
  modules: [
    {
      id: "SecurityConfig",
      file: "config/security/SecurityConfig.java",
      description:
        "Sets which routes need a login, the CORS rules, stateless sessions, and where the JWT filter runs.",
    },
    {
      id: "AuthService",
      file: "auth/service/AuthService.java",
      description: "Registers users, checks logins, and issues the JWT.",
    },
    {
      id: "DashboardService",
      file: "dashboard/service/DashboardService.java",
      description:
        "Totals the owner's products into stock count, low-stock count, inventory value and estimated profit.",
    },
    {
      id: "ProductService",
      file: "product/service/ProductService.java",
      description:
        "Creates, searches, updates and deletes products of a shop the caller owns, and records each stock change.",
    },
    {
      id: "StockTransferService",
      file: "stocktransfer/service/StockTransferService.java",
      description:
        "Moves a quantity of a product from one of the owner's shops to another in one transaction, and records both movements.",
    },
    {
      id: "ShopService",
      file: "shop/service/ShopService.java",
      description:
        "Creates, lists, updates and deletes the owner's shops; refuses to delete a shop that still has products.",
    },
    {
      id: "JwtAuthenticationFilter",
      file: "config/security/JwtAuthenticationFilter.java",
      description:
        "Reads the Bearer token on each request and signs the user in when it is valid.",
    },
    {
      id: "StockMovementService",
      file: "stockmovement/service/StockMovementService.java",
      description:
        "Writes a stock movement record and lists a shop's recent movements, after checking the caller owns the shop.",
    },
    {
      id: "ProductRepository",
      file: "product/repository/ProductRepository.java",
      description:
        "Database access for products, including lookups by shop and owner.",
    },
    {
      id: "JwtService",
      file: "config/security/JwtService.java",
      description: "Builds, reads and validates the signed JWTs.",
    },
    {
      id: "CustomUserDetailsService",
      file: "config/security/CustomUserDetailsService.java",
      description: "Loads a user by email for Spring Security.",
    },
    {
      id: "ShopRepository",
      file: "shop/repository/ShopRepository.java",
      description:
        "Database access for shops, including lookup of a shop by id and owner email.",
    },
    {
      id: "StockMovementRepository",
      file: "stockmovement/repository/StockMovementRepository.java",
      description: "Database access for stock movements, newest first.",
    },
    {
      id: "UserPrincipal",
      file: "config/security/UserPrincipal.java",
      description: "Wraps a User as the object Spring Security works with.",
    },
    {
      id: "UserRepository",
      file: "user/repository/UserRepository.java",
      description: "Database access for users, including lookup by email.",
    },
  ],
  links: [
    { from: "AuthService", to: "JwtService" },
    { from: "AuthService", to: "UserPrincipal" },
    { from: "AuthService", to: "UserRepository" },
    { from: "CustomUserDetailsService", to: "UserPrincipal" },
    { from: "CustomUserDetailsService", to: "UserRepository" },
    { from: "JwtAuthenticationFilter", to: "CustomUserDetailsService" },
    { from: "JwtAuthenticationFilter", to: "JwtService" },
    { from: "SecurityConfig", to: "CustomUserDetailsService" },
    { from: "SecurityConfig", to: "JwtAuthenticationFilter" },
    { from: "DashboardService", to: "ProductRepository" },
    { from: "ProductService", to: "ProductRepository" },
    { from: "ProductService", to: "ShopRepository" },
    { from: "ProductService", to: "StockMovementService" },
    { from: "ShopService", to: "ProductRepository" },
    { from: "ShopService", to: "ShopRepository" },
    { from: "ShopService", to: "UserRepository" },
    { from: "StockMovementService", to: "ShopRepository" },
    { from: "StockMovementService", to: "StockMovementRepository" },
    { from: "StockTransferService", to: "ProductRepository" },
    { from: "StockTransferService", to: "ShopRepository" },
    { from: "StockTransferService", to: "StockMovementService" },
  ],
};
