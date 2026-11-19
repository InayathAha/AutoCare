package com.autocare.security;

import com.autocare.controller.CustomerController;
import com.autocare.controller.EmployeeController;
import com.autocare.controller.InventoryController;
import com.autocare.controller.InvoiceController;
import com.autocare.controller.TaskController;
import com.autocare.dto.TaskResponse;
import com.autocare.service.CustomerService;
import com.autocare.service.EmployeeService;
import com.autocare.service.InventoryService;
import com.autocare.service.InvoiceService;
import com.autocare.service.TaskService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Non-administrator employees (MECHANIC) can sign in with a reduced access level:
 * they may read workshop data and work on service tasks, but staff, billing,
 * stock changes and customer edits are reserved for administrators (MANAGER).
 */
@WebMvcTest(controllers = {EmployeeController.class, CustomerController.class, InventoryController.class,
        InvoiceController.class, TaskController.class})
@Import(SecurityConfig.class)
class StaffAccessLevelTest {

    private static final RequestPostProcessor MECHANIC = user("mechanic@autocare.test").roles("MECHANIC");
    private static final RequestPostProcessor MANAGER = user("manager@autocare.test").roles("MANAGER");

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private EmployeeService employeeService;
    @MockBean
    private CustomerService customerService;
    @MockBean
    private InventoryService inventoryService;
    @MockBean
    private InvoiceService invoiceService;
    @MockBean
    private TaskService taskService;
    @MockBean
    private AuthUserDetailsService authUserDetailsService;

    // ---- What a mechanic CAN do ----

    @Test
    void mechanicCanReadTasksCustomersAndInventory() throws Exception {
        mockMvc.perform(get("/api/v1/tasks").with(MECHANIC)).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/customers").with(MECHANIC)).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/inventory").with(MECHANIC)).andExpect(status().isOk());
    }

    @Test
    void mechanicCanStartAndCompleteTasks() throws Exception {
        mockMvc.perform(post("/api/v1/tasks/t1/start").with(MECHANIC).with(csrf()))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/tasks/t1/complete").with(MECHANIC).with(csrf()))
                .andExpect(status().isOk());

        verify(taskService).start("t1");
        verify(taskService).complete("t1");
    }

    @Test
    void mechanicCanCreateATaskOnAnOpenInvoice() throws Exception {
        TaskResponse created = mock(TaskResponse.class);
        when(created.taskId()).thenReturn("t-new");
        when(taskService.create(eq("i1"), any())).thenReturn(created);

        mockMvc.perform(get("/api/v1/invoices").with(MECHANIC)).andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/invoices/i1/tasks").with(MECHANIC).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"description\":\"Brake check\",\"assignedMechanicId\":\"m1\"}"))
                .andExpect(status().isCreated());

    }

    @Test
    void mechanicCanRecordDiagnosticsOnATask() throws Exception {
        mockMvc.perform(patch("/api/v1/tasks/t1/diagnostics").with(MECHANIC).with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"description\":\"Worn brake pads\"}"))
                .andExpect(status().isOk());

        verify(taskService).updateDiagnostics(eq("t1"), any());
    }

    // ---- What a mechanic CANNOT do ----

    @Test
    void mechanicCannotViewEmployeesOrSalaries() throws Exception {
        expectForbidden(get("/api/v1/employees"));
        expectForbidden(get("/api/v1/employees/e1"));
        verifyNoInteractions(employeeService);
    }

    @Test
    void mechanicCannotAccessBillingDetailsOrChangeInvoices() throws Exception {
        expectForbidden(get("/api/v1/invoices/i1"));
        expectForbidden(get("/api/v1/invoices/i1/receipt"));
        expectForbidden(json(post("/api/v1/invoices")));
        expectForbidden(post("/api/v1/invoices/i1/settle"));
        expectForbidden(json(post("/api/v1/invoices/i1/discount/percentage")));
        verifyNoInteractions(invoiceService);
    }

    @Test
    void mechanicCannotChangeStockOrCustomerRecords() throws Exception {
        expectForbidden(json(post("/api/v1/inventory/P1/restock")));
        expectForbidden(json(put("/api/v1/customers/c1")));
        expectForbidden(get("/api/v1/customers/c1/service-history"));
        verifyNoInteractions(inventoryService, customerService);
    }

    @Test
    void mechanicCannotLogOvertime() throws Exception {
        expectForbidden(json(post("/api/v1/mechanics/m1/overtime")).content("{\"hours\":1}"));
        verifyNoInteractions(employeeService);
    }

    // ---- Administrators keep full access ----

    @Test
    void managerCanViewEmployeesAndInvoices() throws Exception {
        mockMvc.perform(get("/api/v1/employees").with(MANAGER)).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/invoices").with(MANAGER)).andExpect(status().isOk());

        verify(employeeService).list(eq(null), eq(null));
        verify(invoiceService).list(null);
    }

    private MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder builder) {
        return builder.contentType(MediaType.APPLICATION_JSON).content("{}");
    }

    private void expectForbidden(MockHttpServletRequestBuilder builder) throws Exception {
        mockMvc.perform(builder.with(MECHANIC).with(csrf()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));
    }
}
