package com.informix.demo.service;

import com.informix.demo.domain.Customer;
import com.informix.demo.dto.CreateCustomerDTO;
import com.informix.demo.dto.CustomerDTO;
import com.informix.demo.dto.UpdateCustomerDTO;
import com.informix.demo.exception.BusinessRuleException;
import com.informix.demo.exception.ResourceNotFoundException;
import com.informix.demo.repository.CustomerRepository;
import com.informix.demo.repository.OrderRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Serviço de manutenção de clientes.
 * Origem: d4_cust.4gl (customer, add_customer, input_cust, query_customer, update_customer, delete_customer)
 */
@Service
@Transactional
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final OrderRepository orderRepository;
    private final StateService stateService;

    public CustomerService(CustomerRepository customerRepository,
                           OrderRepository orderRepository,
                           StateService stateService) {
        this.customerRepository = customerRepository;
        this.orderRepository = orderRepository;
        this.stateService = stateService;
    }

    /**
     * Inclusão de um novo cliente.
     * Regra RN-01: Número do cliente gerado pelo banco via SERIAL(101) (d4_cust.4gl:92-94, mkstore4.4gl:89).
     * Regra RN-02: Estado em maiúsculas (forms/custform.per:30).
     * Regra RN-03: Estado validado contra a tabela state (d4_cust.4gl:260-268).
     * Origem: d4_cust.4gl:75-97 (input_cust)
     */
    public CustomerDTO create(CreateCustomerDTO dto) {
        String normalizedState = dto.normalizedState();
        if (normalizedState != null && !normalizedState.isEmpty()) {
            stateService.validateState(normalizedState);
        }

        Customer customer = new Customer();
        customer.setFname(dto.fname() != null ? dto.fname().trim() : null);
        customer.setLname(dto.lname() != null ? dto.lname().trim() : null);
        customer.setCompany(dto.company() != null ? dto.company().trim() : null);
        customer.setAddress1(dto.address1() != null ? dto.address1().trim() : null);
        customer.setAddress2(dto.address2() != null ? dto.address2().trim() : null);
        customer.setCity(dto.city() != null ? dto.city().trim() : null);
        customer.setState(normalizedState);
        customer.setZipcode(dto.zipcode() != null ? dto.zipcode().trim() : null);
        customer.setPhone(dto.phone() != null ? dto.phone().trim() : null);

        Customer saved = customerRepository.save(customer);
        return CustomerDTO.fromEntity(saved);
    }

    /**
     * Consulta detalhada de cliente por ID.
     * Origem: d4_cust.4gl:125-130
     */
    @Transactional(readOnly = true)
    public CustomerDTO findById(Integer id) {
        Customer customer = findEntityById(id);
        return CustomerDTO.fromEntity(customer);
    }

    @Transactional(readOnly = true)
    public Customer findEntityById(Integer id) {
        if (id == null) {
            throw new ResourceNotFoundException("Customer number is required");
        }
        return customerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Customer not found with number: " + id));
    }

    /**
     * Consulta com filtros por exemplo (QBE) ordenada alfabeticamente por sobrenome (lname).
     * Regra RN-05: Busca de cliente por exemplo ordenada por lname (d4_cust.4gl:100-125).
     * Origem: d4_cust.4gl:100-176 (query_customer)
     */
    @Transactional(readOnly = true)
    public List<CustomerDTO> search(String fname, String lname, String company,
                                    String city, String state, String zipcode, String phone,
                                    Integer page, Integer size) {
        String cleanFname = cleanParam(fname);
        String cleanLname = cleanParam(lname);
        String cleanCompany = cleanParam(company);
        String cleanCity = cleanParam(city);
        String cleanState = cleanParam(state);
        String cleanZipcode = cleanParam(zipcode);
        String cleanPhone = cleanParam(phone);

        // Paginação opcional: sem page/size devolve todos os registros (navegação completa do BROWSE)
        if (page != null && size != null) {
            if (page < 0 || size < 1) {
                throw new BusinessRuleException("Page must be >= 0 and size must be >= 1", "INVALID_PAGINATION");
            }
            return customerRepository.findByCriteriaPaged(
                    cleanFname, cleanLname, cleanCompany, cleanCity, cleanState, cleanZipcode, cleanPhone,
                    PageRequest.of(page, size)
            ).stream().map(CustomerDTO::fromEntity).toList();
        }

        return customerRepository.findByCriteria(
                cleanFname, cleanLname, cleanCompany, cleanCity, cleanState, cleanZipcode, cleanPhone
        ).stream().map(CustomerDTO::fromEntity).toList();
    }

    /**
     * Atualização de dados cadastrais do cliente.
     * Regra RN-02: Estado em maiúsculas (forms/custform.per:30).
     * Regra RN-03: Validação de estado (d4_cust.4gl:260-268).
     * Regra RN-06: Alteração exige cliente previamente selecionado (d4_cust.4gl:182-186).
     * Origem: d4_cust.4gl:179-207 (update_customer)
     */
    public CustomerDTO update(Integer id, UpdateCustomerDTO dto) {
        Customer customer = findEntityById(id);

        String normalizedState = dto.normalizedState();
        if (normalizedState != null && !normalizedState.isEmpty()) {
            stateService.validateState(normalizedState);
        }

        customer.setFname(dto.fname() != null ? dto.fname().trim() : null);
        customer.setLname(dto.lname() != null ? dto.lname().trim() : null);
        customer.setCompany(dto.company() != null ? dto.company().trim() : null);
        customer.setAddress1(dto.address1() != null ? dto.address1().trim() : null);
        customer.setAddress2(dto.address2() != null ? dto.address2().trim() : null);
        customer.setCity(dto.city() != null ? dto.city().trim() : null);
        customer.setState(normalizedState);
        customer.setZipcode(dto.zipcode() != null ? dto.zipcode().trim() : null);
        customer.setPhone(dto.phone() != null ? dto.phone().trim() : null);

        Customer updated = customerRepository.save(customer);
        return CustomerDTO.fromEntity(updated);
    }

    /**
     * Exclusão de cliente.
     * Regra RN-06: Exclusão exige cliente previamente selecionado (d4_cust.4gl:214-219).
     * Regra RN-07: Cliente com pedidos não pode ser excluído (d4_cust.4gl:221-228).
     * Origem: d4_cust.4gl:210-241 (delete_customer)
     */
    public void delete(Integer id) {
        Customer customer = findEntityById(id);

        // SELECT COUNT(*) INTO num_orders FROM orders WHERE customer_num = p_customer.customer_num
        long numOrders = orderRepository.countByCustomerNum(customer.getCustomerNum());
        if (numOrders > 0) {
            // Mensagem e regra exata do 4GL d4_cust.4gl:225
            throw new BusinessRuleException(
                    "This customer has active orders and can not be removed",
                    "CUSTOMER_HAS_ACTIVE_ORDERS"
            );
        }

        customerRepository.delete(customer);
    }

    private String cleanParam(String str) {
        return (str != null && !str.trim().isEmpty()) ? str.trim() : null;
    }
}
